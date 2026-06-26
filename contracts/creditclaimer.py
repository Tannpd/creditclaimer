# v0.2.16
# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }

# =============================================================================
#  creditclaimer.py — CreditClaimer Copyright Arbitrator
#  GenLayer Intelligent Contract (v0.2.16)
# =============================================================================

from genlayer import *
import json

def to_address(val) -> Address:
    """
    Ensures input addresses are represented as pure Address structures,
    protecting against string/int input deserialization issues in GenLayer Studio UI.
    """
    if isinstance(val, Address):
        return val
    if isinstance(val, int):
        return Address(f"0x{val:040x}")
    if isinstance(val, str):
        if val.startswith("0x"):
            return Address(val)
        try:
            return Address(f"0x{int(val):040x}")
        except Exception:
            return Address(val)
    return Address(str(val))

class Contract(gl.Contract):
    """
    CreditClaimer Smart Contract
    ============================
    A decentralized arbitrator designed to protect content creators from having their
    content copied or reworded by aggregators. If plagiarism is verified by AI consensus,
    the creator is refunded; if clean, the deposit is slashed and paid to the suspect.
    """

    # Monotonic claim counter
    claims_count:             u64

    # Storage Mappings (Pre-initialized by the VM; do not reassign in __init__)
    claim_creator:            TreeMap[u64, Address]
    claim_suspect:            TreeMap[u64, Address]
    claim_deposit:            TreeMap[u64, u256]
    claim_original_url:       TreeMap[u64, str]
    claim_stolen_url:         TreeMap[u64, str]
    claim_is_plagiarized:     TreeMap[u64, bool]
    claim_similarity_score:   TreeMap[u64, u256]      # 0 to 100
    claim_forensic_analysis:  TreeMap[u64, str]       # Decrypted hacker-log
    claim_status:             TreeMap[u64, str]       # "PENDING", "PLAGIARIZED", "CLEAN", "FAILED"

    def __init__(self) -> None:
        """
        Constructor. Setup counter. Storage TreeMaps are VM-managed.
        """
        self.claims_count = 0

    @gl.public.write
    def file_claim(self, suspect: Address, original_url: str, stolen_url: str) -> int:
        """
        Files a copyright claim, locking the deposit amount and triggering AI adjudication.
        """
        deposit = int(gl.message.value)
        if deposit <= 0:
            raise UserError("You must lock a positive GEN deposit to file a plagiarism claim.")
        if len(original_url.strip()) == 0 or len(stolen_url.strip()) == 0:
            raise UserError("Original URL and Stolen URL cannot be empty.")

        cid = self.claims_count
        self.claim_creator[cid] = gl.message.sender_address
        self.claim_suspect[cid] = to_address(suspect)
        self.claim_deposit[cid] = deposit
        self.claim_original_url[cid] = original_url.strip()
        self.claim_stolen_url[cid] = stolen_url.strip()
        self.claim_is_plagiarized[cid] = False
        self.claim_similarity_score[cid] = 0
        self.claim_forensic_analysis[cid] = "Claim filed. Running forensic plagiarism investigation."
        self.claim_status[cid] = "PENDING"

        # Non-Deterministic block
        def leader_fn() -> str:
            # 1. Render Original post
            original_failed = False
            try:
                original_raw = gl.nondet.web.render(original_url)
                original_text = original_raw.strip()
            except Exception as e:
                original_failed = True
                original_text = f"ERROR: Original post failed to render: {str(e)}"

            # 2. Render Stolen post
            stolen_failed = False
            try:
                stolen_raw = gl.nondet.web.render(stolen_url)
                stolen_text = stolen_raw.strip()
            except Exception as e:
                stolen_failed = True
                stolen_text = f"ERROR: Suspect post failed to render: {str(e)}"

            # Handle edge case where both render fails
            if original_failed and stolen_failed:
                return json.dumps({
                    "error": "BOTH_URLS_FAILED",
                    "is_plagiarized": False,
                    "similarity_score": 0,
                    "forensic_analysis": "Forensic arbitrator failed to parse both the original and suspect URLs. Claim dismissed due to lack of evidence."
                })

            # Check if one page failed to render (exit early or penalize)
            if original_failed:
                return json.dumps({
                    "error": "ORIGINAL_URL_FAILED",
                    "is_plagiarized": False,
                    "similarity_score": 0,
                    "forensic_analysis": "Failed to scrape the claimant's original post URL. Plagiarism cannot be verified."
                })

            if stolen_failed:
                # If aggregator's post has been deleted or is 404, we can consider the claim solved
                return json.dumps({
                    "is_plagiarized": True,
                    "similarity_score": 100,
                    "forensic_analysis": "The suspect aggregator post is unreachable or deleted (404). Plagiarism is assumed to prevent content evasion."
                })

            # Edge Case: Check for extremely short content
            if len(original_text) < 15 or len(stolen_text) < 15:
                return json.dumps({
                    "is_plagiarized": False,
                    "similarity_score": 0,
                    "forensic_analysis": "Content is too brief (e.g. less than 15 characters) to establish copyright originality or plagiarism."
                })

            original_excerpt = original_text[:4000]
            stolen_excerpt = stolen_text[:4000]

            # 3. Formulate Plagiarism Detector Prompt
            prompt = f"""You are a Forensic Copyright Adjudicator and Code-Sleuth Arbitrator on a decentralized content registry.
Your task is to analyze claims of social media plagiarism, copying, or spin-botting by comparing an Original Post with an aggregator's suspected Stolen Post.

Original URL: {original_url}
Original Content Excerpt:
--- START ORIGINAL ---
{original_excerpt}
--- END ORIGINAL ---

Suspected Stolen URL: {stolen_url}
Suspected Stolen Content Excerpt:
--- START SUSPECTED STOLEN ---
{stolen_excerpt}
--- END SUSPECTED STOLEN ---

Please analyze:
1. Chronology: If timestamps or posting dates are visible, verify if the Original Content is older.
2. Phrase Matching: Check for exact copy-pasting, sentence structural overlap, or lazy synonyms (spin-botting).
3. Core Idea: Is the central joke, meme concept, or technical insight directly stolen without credit?
4. Determine if "is_plagiarized" should be true or false.
5. Calculate a "similarity_score" from 0 to 100 (100 being identical text/meaning, 0 being completely unrelated).

Your output MUST be a single, valid JSON object with EXACTLY these keys:
{{
  "is_plagiarized": true | false,
  "similarity_score": <int between 0 and 100>,
  "forensic_analysis": "<professional 2-3 sentence technical description of plagiarism alignment and chronology>"
}}
Do NOT wrap the JSON in markdown code blocks. Do NOT return any extra text. Return only raw JSON."""

            try:
                raw_output = gl.nondet.exec_prompt(prompt)
            except Exception as e:
                return json.dumps({
                    "error": f"LLM_EXECUTION_FAILED: {str(e)}",
                    "is_plagiarized": False,
                    "similarity_score": 0,
                    "forensic_analysis": "Internal AI plagiarism assessment failed during execution."
                })

            cleaned = raw_output.strip()
            # Clean markdown code blocks if present
            if cleaned.startswith("```"):
                lines = cleaned.split("\n")
                inner = []
                for line in lines[1:]:
                    if line.strip() == "```":
                        break
                    inner.append(line)
                cleaned = "\n".join(inner).strip()

            try:
                parsed = json.loads(cleaned)
                is_plag = bool(parsed.get("is_plagiarized", False))
                score = int(parsed.get("similarity_score", 0))
                analysis = str(parsed.get("forensic_analysis", "")).strip()

                if score < 0: score = 0
                if score > 100: score = 100

                return json.dumps({
                    "is_plagiarized": is_plag,
                    "similarity_score": score,
                    "forensic_analysis": analysis[:1000]
                })
            except Exception as e:
                return json.dumps({
                    "error": f"JSON_PARSE_FAILED: {str(e)}",
                    "is_plagiarized": False,
                    "similarity_score": 0,
                    "forensic_analysis": f"AI evaluation response was unparseable: {cleaned}"
                })

        def validator_fn(leader_result: str) -> bool:
            """
            Consensus on a Spectrum Validator:
            Validates that:
            1. The core boolean matches (leader["is_plagiarized"] == validator["is_plagiarized"])
            2. The similarity_score is within an acceptable threshold (abs(leader["similarity_score"] - validator["similarity_score"]) <= 10)
            """
            try:
                leader_data = json.loads(leader_result)
            except Exception:
                return False

            if "error" in leader_data:
                allowed_errors = {"BOTH_URLS_FAILED", "ORIGINAL_URL_FAILED", "LLM_EXECUTION_FAILED", "JSON_PARSE_FAILED"}
                return any(err in str(leader_data.get("error", "")) for err in allowed_errors)

            validator_raw = leader_fn()
            try:
                validator_data = json.loads(validator_raw)
            except Exception:
                return True  # Abstain on local validation errors

            if "error" in validator_data:
                return True

            leader_plag = bool(leader_data.get("is_plagiarized", False))
            validator_plag = bool(validator_data.get("is_plagiarized", False))

            if leader_plag != validator_plag:
                return False

            leader_score = int(leader_data.get("similarity_score", 0))
            validator_score = int(validator_data.get("similarity_score", 0))

            return abs(leader_score - validator_score) <= 10

        # Execute Consensus on GenLayer VM
        consensus_json = gl.vm.run_nondet_unsafe(leader_fn, validator_fn)

        try:
            res = json.loads(consensus_json)
        except Exception:
            self.claim_status[cid] = "FAILED"
            self.claim_forensic_analysis[cid] = "Consensus outcome was unparseable."
            return

        if "error" in res:
            self.claim_status[cid] = "FAILED"
            self.claim_forensic_analysis[cid] = f"Claim verification failed: {res.get('error')}. Detail: {res.get('forensic_analysis')}"
            return

        is_plagiarized = bool(res.get("is_plagiarized", False))
        score = int(res.get("similarity_score", 0))
        analysis = str(res.get("forensic_analysis", "AI plagiarism check complete."))

        self.claim_is_plagiarized[cid] = is_plagiarized
        self.claim_similarity_score[cid] = score
        self.claim_forensic_analysis[cid] = analysis

        creator = self.claim_creator.get(cid, Address("0x0000000000000000000000000000000000000000"))
        suspect = self.claim_suspect.get(cid, Address("0x0000000000000000000000000000000000000000"))

        if is_plagiarized:
            # Plagiarism confirmed: refund deposit to Creator
            self.claim_status[cid] = "PLAGIARIZED"
            self.claim_deposit[cid] = 0
            
            other = gl.get_contract_at(creator)
            other.emit_transfer(value=u256(deposit))
        else:
            # False claim: slash deposit and pay to suspect as compensation
            self.claim_status[cid] = "CLEAN"
            self.claim_deposit[cid] = 0
            
            other = gl.get_contract_at(suspect)
            other.emit_transfer(value=u256(deposit))

        self.claims_count = int(cid) + 1
        return int(cid)

    @gl.public.view
    def get_claim(self, claim_id: int) -> str:
        """
        Returns details of a copyright claim in JSON format.
        """
        if claim_id < 0 or claim_id >= int(self.claims_count):
            return "{}"

        creator = self.claim_creator.get(claim_id, Address("0x0000000000000000000000000000000000000000"))
        suspect = self.claim_suspect.get(claim_id, Address("0x0000000000000000000000000000000000000000"))
        deposit = int(self.claim_deposit.get(claim_id, 0))
        original = self.claim_original_url.get(claim_id, "")
        stolen = self.claim_stolen_url.get(claim_id, "")
        is_plag = bool(self.claim_is_plagiarized.get(claim_id, False))
        score = int(self.claim_similarity_score.get(claim_id, 0))
        analysis = self.claim_forensic_analysis.get(claim_id, "")
        status = self.claim_status.get(claim_id, "PENDING")

        return json.dumps({
            "id": claim_id,
            "creator": str(creator),
            "suspect": str(suspect),
            "deposit": deposit,
            "original_url": original,
            "stolen_url": stolen,
            "is_plagiarized": is_plag,
            "similarity_score": score,
            "forensic_analysis": analysis,
            "status": status
        })

    @gl.public.view
    def get_claims_count(self) -> int:
        """
        Returns the total count of copyright claims filed.
        """
        return int(self.claims_count)
