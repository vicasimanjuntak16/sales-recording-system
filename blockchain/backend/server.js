const express = require('express');
const cors = require('cors');
const { Web3 } = require('web3');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

const web3 = new Web3('http://127.0.0.1:8545');

let contract;
let contractAddress;

const initContract = async () => {
    try {
        const buildPath = path.join(__dirname, '../build/contracts/SalesLedger.json');
        
        if (!fs.existsSync(buildPath)) {
            console.log('Contract not deployed yet. Please run: truffle migrate');
            return;
        }

        const contractJson = JSON.parse(fs.readFileSync(buildPath, 'utf8'));
        const networkId = await web3.eth.net.getId();
        console.log('Current network ID:', networkId);
        
        const deployedNetwork = contractJson.networks[networkId];

        if (deployedNetwork) {
            contractAddress = deployedNetwork.address;
            contract = new web3.eth.Contract(contractJson.abi, contractAddress);
            console.log('Contract initialized successfully at:', contractAddress);
        } else {
            const availableNetworks = Object.keys(contractJson.networks);
            console.error('ERROR: Contract not found on network', networkId);
            console.error('Available networks:', availableNetworks);
            console.error('Please run: truffle migrate --reset');
        }
    } catch (error) {
        console.error('Error initializing contract:', error);
    }
};

app.post('/api/auth/login', async (req, res) => {
    try {
        const { address } = req.body;
        
        if (!address || !web3.utils.isAddress(address)) {
            return res.status(400).json({ error: 'Invalid address' });
        }

        if (!contract) {
            return res.status(503).json({ error: 'Contract not initialized. Please deploy the contract first.' });
        }

        const isFinance = await contract.methods.isFinance(address).call();
        const isOwner = await contract.methods.isOwner(address).call();

        let role = null;
        if (isFinance) role = 'finance';
        else if (isOwner) role = 'owner';

        res.json({ 
            success: true,
            address,
            role
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed', details: error.message });
    }
});

app.post('/api/roles/grant-finance', async (req, res) => {
    try {
        const { adminAddress, targetAddress } = req.body;

        if (!contract) {
            return res.status(503).json({ error: 'Contract not initialized. Please deploy the contract first.' });
        }

        const tx = await contract.methods.grantFinanceRole(targetAddress).send({
            from: adminAddress,
            gas: 200000
        });

        res.json({ 
            success: true,
            transactionHash: tx.transactionHash
        });
    } catch (error) {
        console.error('Grant finance role error:', error);
        res.status(500).json({ error: 'Failed to grant role', details: error.message });
    }
});

app.post('/api/roles/grant-owner', async (req, res) => {
    try {
        const { adminAddress, targetAddress } = req.body;

        if (!contract) {
            return res.status(503).json({ error: 'Contract not initialized. Please deploy the contract first.' });
        }

        const tx = await contract.methods.grantOwnerRole(targetAddress).send({
            from: adminAddress,
            gas: 200000
        });

        res.json({ 
            success: true,
            transactionHash: tx.transactionHash
        });
    } catch (error) {
        console.error('Grant owner role error:', error);
        res.status(500).json({ error: 'Failed to grant role', details: error.message });
    }
});

app.post('/api/transactions/store', async (req, res) => {
    try {
        const { product, quantity, price, date, address } = req.body;

        if (!product || !quantity || !price || !date || !address) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (!contract) {
            return res.status(503).json({ error: 'Contract not initialized. Please deploy the contract first.' });
        }

        const result = await contract.methods
            .storeTransaction(product, quantity, price, date)
            .send({ 
                from: address,
                gas: 300000
            });

        const txId = result.events.TransactionStored.returnValues.id;
        const txHash = result.events.TransactionStored.returnValues.txHash;

        res.json({ 
            success: true,
            transactionId: txId.toString(),
            transactionHash: txHash,
            blockHash: result.transactionHash
        });
    } catch (error) {
        console.error('Store transaction error:', error);
        res.status(500).json({ error: 'Failed to store transaction', details: error.message });
    }
});

app.get('/api/transactions/list', async (req, res) => {
    try {
        const { address } = req.query;

        if (!address) {
            return res.status(400).json({ error: 'Address required' });
        }

        if (!contract) {
            return res.status(503).json({ error: 'Contract not initialized. Please deploy the contract first.' });
        }

        const transactions = await contract.methods.getTransactions().call({ from: address });

        const formattedTransactions = transactions.map(tx => ({
            id: tx.id.toString(),
            product: tx.product,
            quantity: tx.quantity.toString(),
            price: tx.price.toString(),
            date: tx.date.toString(),
            hash: tx.txHash,
            submittedBy: tx.submittedBy
        }));

        res.json({ 
            success: true,
            transactions: formattedTransactions
        });
    } catch (error) {
        console.error('Get transactions error:', error);
        res.status(500).json({ error: 'Failed to get transactions', details: error.message });
    }
});

app.post('/api/transactions/verify', async (req, res) => {
    try {
        const { id, hash, address } = req.body;

        if (id === undefined || !hash || !address) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (!contract) {
            return res.status(503).json({ error: 'Contract not initialized. Please deploy the contract first.' });
        }

        const isValid = await contract.methods
            .verifyStoredHash(id, hash)
            .call({ from: address });

        res.json({ 
            success: true,
            isValid,
            status: isValid ? 'VALID' : 'INVALID'
        });
    } catch (error) {
        console.error('Verify transaction error:', error);
        res.status(500).json({ error: 'Failed to verify transaction', details: error.message });
    }
});

app.get('/api/contract/address', (req, res) => {
    res.json({ 
        success: true,
        address: contractAddress 
    });
});

initContract().then(() => {
    app.listen(PORT, () => {
        console.log('Server running on http://localhost:${PORT}');
    });
});