// 1. PATCH BIGINT (Wajib)
BigInt.prototype.toJSON = function() { return this.toString() }

const express = require('express');
const cors = require('cors');
const { Web3 } = require('web3');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// 2. KONEKSI (Port 8545)
const web3 = new Web3("http://127.0.0.1:8545"); 

// 3. LOAD KONTRAK
const contractPath = path.join(__dirname, 'blockchain', 'build', 'contracts', 'SalesLedger.json');
let contract = null;

const initContract = async () => {
    try {
        if (fs.existsSync(contractPath)) {
            const contractJSON = JSON.parse(fs.readFileSync(contractPath, 'utf8'));
            const netId = await web3.eth.net.getId();
            console.log('🔗 Terhubung ke Network ID: ' + netId);
            
            const deployedNetwork = contractJSON.networks[netId.toString()] || contractJSON.networks["1337"] || contractJSON.networks["5777"];

            if (deployedNetwork) {
                contract = new web3.eth.Contract(contractJSON.abi, deployedNetwork.address);
                console.log('✅ Kontrak Terhubung: ' + deployedNetwork.address);
            } else {
                console.log('❌ Kontrak tidak ditemukan di network ini.');
            }
        } else {
            console.log('❌ File JSON tidak ditemukan.');
        }
    } catch (error) {
        console.log('❌ Gagal init kontrak: ' + error.message);
    }
};

// --- API ENDPOINTS ---

app.post('/api/auth/login', async (req, res) => {
    try {
        const { address } = req.body;
        if (!contract) return res.status(503).json({ error: "Kontrak belum terhubung" });

        const isFinance = await contract.methods.isFinance(address).call();
        const isOwner = await contract.methods.isOwner(address).call();
        
        let role = null;
        if (isFinance) role = 'finance';
        if (isOwner) role = 'owner';

        if (role) res.json({ success: true, role });
        else res.json({ success: false, message: "No role assigned" });
    } catch (error) {
        console.error("LOGIN ERROR:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/transactions/store', async (req, res) => {
    try {
        const { product, quantity, price, date, address } = req.body;
        if (!contract) return res.status(503).json({ error: "Kontrak belum terhubung" });

        // Gas Limit Manual (Aman dari error BigInt)
        const receipt = await contract.methods.storeTransaction(product, quantity, price, date)
            .send({ from: address, gas: 600000 });

        res.json({
            success: true,
            transactionId: receipt.events.TransactionStored.returnValues.id.toString(),
            transactionHash: receipt.transactionHash,
            blockHash: receipt.blockHash
        });
    } catch (error) {
        console.error("STORE ERROR:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// --- PERBAIKAN UTAMA ADA DI SINI ---
app.get('/api/transactions/list', async (req, res) => {
    try {
        // 1. Ambil address dari parameter URL (?address=0x...)
        const { address } = req.query; 
        
        if (!contract) return res.status(503).json({ error: "Kontrak belum terhubung" });
        
        // 2. PENTING: Masukkan { from: address } agar kontrak tahu ini OWNER yang minta
        const txs = await contract.methods.getTransactions().call({ from: address });
        
        const formattedTxs = txs.map(tx => ({
            id: tx.id.toString(),
            product: tx.product,
            quantity: tx.quantity.toString(),
            price: tx.price.toString(),
            date: tx.date.toString(),
            hash: tx.txHash,
            submittedBy: tx.submittedBy
        }));
        res.json({ success: true, transactions: formattedTxs });
    } catch (error) {
        console.error("LIST ERROR:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});
// ------------------------------------

app.post('/api/transactions/verify', async (req, res) => {
    try {
        const { id, hash, address } = req.body; // Butuh address juga
        if (!contract) return res.status(503).json({ error: "Kontrak belum terhubung" });
        
        // Tambahkan { from: address } juga di sini
        const isValid = await contract.methods.verifyStoredHash(id, hash).call({ from: address });
        
        res.json({ success: true, isValid, status: isValid ? "VALID" : "INVALID" });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

initContract().then(() => {
    app.listen(PORT, () => {
        console.log('🚀 Server berjalan di http://localhost:' + PORT);
    });
});