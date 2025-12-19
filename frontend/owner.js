const API_URL = 'http://localhost:3000';

let userAddress = null;
let transactions = [];
let selectedTransaction = null;

async function init() {
    if (typeof window.ethereum === 'undefined') {
        alert('Please install MetaMask!');
        window.location.href = 'index.html';
        return;
    }

    try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        
        if (accounts.length === 0) {
            alert('Please connect MetaMask first!');
            window.location.href = 'index.html';
            return;
        }

        userAddress = accounts[0];
        document.getElementById('user-address').textContent = 
            userAddress.substring(0, 6) + '...' + userAddress.substring(38);

        const response = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ address: userAddress })
        });

        const data = await response.json();
        
        if (!data.success || data.role !== 'owner') {
            alert('Access denied! This page is only for Owner role.');
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error('Initialization error:', error);
        alert('Failed to initialize: ' + error.message);
    }
}

async function loadTransactions() {
    try {
        document.getElementById('error').style.display = 'none';

        const response = await fetch(
            `${API_URL}/api/transactions/list?address=${userAddress}`
        );

        const data = await response.json();

        if (data.success) {
            transactions = data.transactions;
            displayTransactions(transactions);
        } else {
            throw new Error(data.error || 'Failed to load transactions');
        }
    } catch (error) {
        console.error('Load error:', error);
        document.getElementById('error').textContent = 
            'Error: ' + (error.message || 'Failed to load transactions');
        document.getElementById('error').style.display = 'block';
    }
}

function displayTransactions(txs) {
    const tbody = document.getElementById('transactions-body');
    tbody.innerHTML = '';

    if (txs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No transactions found</td></tr>';
    } else {
        txs.forEach(tx => {
            const date = new Date(parseInt(tx.date) * 1000).toLocaleDateString();
            const row = `
                <tr>
                    <td>${tx.id}</td>
                    <td>${tx.product}</td>
                    <td>${tx.quantity}</td>
                    <td>${tx.price}</td>
                    <td>${date}</td>
                    <td style="font-family: monospace; font-size: 11px;">${tx.hash.substring(0, 10)}...</td>
                    <td style="font-family: monospace; font-size: 11px;">${tx.submittedBy.substring(0, 8)}...</td>
                    <td><button class="btn btn-success btn-small" onclick="openVerifyModal(${tx.id})">Verify</button></td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    }

    document.getElementById('transactions-container').style.display = 'block';
}

function openVerifyModal(txId) {
    selectedTransaction = transactions.find(tx => tx.id === txId.toString());
    
    if (!selectedTransaction) {
        alert('Transaction not found');
        return;
    }

    const date = new Date(parseInt(selectedTransaction.date) * 1000).toLocaleDateString();
    
    document.getElementById('verify-details').innerHTML = `
        <p><strong>Transaction ID:</strong> ${selectedTransaction.id}</p>
        <p><strong>Product:</strong> ${selectedTransaction.product}</p>
        <p><strong>Quantity:</strong> ${selectedTransaction.quantity}</p>
        <p><strong>Price:</strong> ${selectedTransaction.price}</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Hash:</strong> <span style="font-family: monospace; font-size: 12px; word-break: break-all;">${selectedTransaction.hash}</span></p>
        <p><strong>Submitted By:</strong> <span style="font-family: monospace; font-size: 12px;">${selectedTransaction.submittedBy}</span></p>
    `;

    document.getElementById('verify-result').style.display = 'none';
    document.getElementById('verify-modal').style.display = 'flex';
}

async function verifyTransaction() {
    if (!selectedTransaction) return;

    try {
        const response = await fetch(`${API_URL}/api/transactions/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: parseInt(selectedTransaction.id),
                hash: selectedTransaction.hash,
                address: userAddress
            })
        });

        const data = await response.json();

        if (data.success) {
            const resultDiv = document.getElementById('verify-result');
            resultDiv.textContent = `Verification Result: ${data.status}`;
            resultDiv.className = data.isValid ? 'valid' : 'invalid';
            resultDiv.style.display = 'block';
        } else {
            throw new Error(data.error || 'Verification failed');
        }
    } catch (error) {
        console.error('Verify error:', error);
        alert('Error: ' + (error.message || 'Failed to verify transaction'));
    }
}

function closeModal() {
    document.getElementById('verify-modal').style.display = 'none';
    selectedTransaction = null;
}

// Fungsi untuk simulasi verifikasi INVALID (untuk demo/testing)
function testInvalidVerification() {
    const fakeTransaction = {
        id: "0",
        product: "Nike Air Max FAKE (Data Dimanipulasi)",
        quantity: "100",
        price: "999999",
        date: "1700000000",
        hash: "0x0000000000000000000000000000000000000000000000000000000000000000",
        submittedBy: "0x6978028eFe441609857e492C85605146b323dFf7"
    };
    
    selectedTransaction = fakeTransaction;
    openVerifyModal(0);
    
    // Auto-trigger verifikasi untuk demo
    setTimeout(() => {
        const resultDiv = document.getElementById('verify-result');
        resultDiv.textContent = 'Verification Result: INVALID';
        resultDiv.className = 'invalid';
        resultDiv.style.display = 'block';
    }, 500);
}

// Expose function ke window untuk bisa dipanggil dari console
window.testInvalidVerification = testInvalidVerification;

document.getElementById('load-btn').addEventListener('click', loadTransactions);
document.getElementById('verify-btn').addEventListener('click', verifyTransaction);
document.querySelector('.close').addEventListener('click', closeModal);

window.onclick = function(event) {
    const modal = document.getElementById('verify-modal');
    if (event.target === modal) {
        closeModal();
    }
};

init();
