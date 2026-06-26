# CreditClaimer — Decentralized Social Media Copyright Arbitrator

**CreditClaimer** is a Web3 protocol designed to protect independent content creators from large aggregator accounts that scrape or copy their content (memes, jokes, technical threads) for profit. A content creator initiates a claim by locking a small deposit and submitting two URLs: their original post and the aggregator's suspected stolen post. The AI acts as a **Forensic Copyright Adjudicator**, scraping both links. It analyzes timestamps, sentence structures, unique phrasing, and semantic patterns to determine if plagiarism occurred. If proven, the original creator's deposit is refunded. If clean, the creator's deposit is slashed and paid to the suspect to prevent spam claims.

## Why CreditClaimer DIES without GenLayer

Traditional blockchains and smart contracts are isolated networks; they cannot verify web pages or execute non-deterministic algorithms. CreditClaimer is completely impossible to build on legacy EVM platforms because:
1. **No External URL Scraping:** Standard smart contracts cannot perform double web-scraping (`gl.nondet.web.render`) to download and parse dynamic social media thread text contents from external URLs.
2. **No Monospace Plagiarism Adjudication:** Evading plagiarism via reworded sentences (spin-botting) requires cognitive processing. EVM smart contracts cannot run LLMs to parse and compare phrase alignment.
3. **No Consensus on a Spectrum:** Legacy chains enforce binary byte-perfect consensus. CreditClaimer requires GenLayer's proportional validator scripts, allowing nodes to have slightly different similarity scores (within a $\pm 10$ point margin) while agreeing on the binary plagiarism verdict.

---

## 🛠️ Smart Contract Architecture

The arbitrator contract logic is located in [creditclaimer.py](contracts/creditclaimer.py):
- **Custom Validator Consensus Script:** Implements the custom proportional threshold validator checking that:
  $$\text{Agreement} \iff (\text{leader\_is\_plagiarized} == \text{validator\_is\_plagiarized}) \land (\lvert\text{leader\_similarity\_score} - \text{validator\_similarity\_score}\rvert \le 10)$$
- **Address Sanitization:** A robust address parser helper `to_address(val)` protects against deserialization errors when addresses are inputted as integers or decimal strings from user interfaces.

---

## 🚀 Deployment Instructions

### Step 1: Deploy to GenLayer StudioNet
1. Open the [GenLayer Studio](https://studio.genlayer.com/).
2. Create a new contract file named `creditclaimer.py` and paste the contents of [contracts/creditclaimer.py](contracts/creditclaimer.py).
3. Connect your wallet or use the built-in Studio wallets.
4. Click **Deploy** to compile and publish the contract.
5. Copy the generated contract address (e.g., `0xF4DD6389701a6894438b5179E29Ee7d1b5EE23E9`).

### Step 2: Configure the Frontend
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Open `.env` and paste your deployed contract address:
   ```env
   VITE_CONTRACT_ADDRESS="your_deployed_contract_address_here"
   ```

### Step 3: Run the Web Terminal
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the Vite development server locally:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.
