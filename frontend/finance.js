const API_URL = 'http://localhost:3000';

let userAddress = null;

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
        
        if (!data.success || data.role !== 'finance') {
            alert('Access denied! This page is only for Finance role.');
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error('Initialization error:', error);
        alert('Failed to initialize: ' + error.message);
    }
}

document.getElementById('transaction-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const product = document.getElementById('product').value;
    const quantity = document.getElementById('quantity').value;
    const price = document.getElementById('price').value;
    const dateValue = document.getElementById('date').value;
    
    const dateTimestamp = Math.floor(new Date(dateValue).getTime() / 1000);

    document.getElementById('result').style.display = 'none';
    document.getElementById('error').style.display = 'none';

    try {
        const response = await fetch(`${API_URL}/api/transactions/store`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                product,
                quantity: String(quantity),
                price: String(price),
                date: String(dateTimestamp),
                address: userAddress
            })
        });

        const data = await response.json();

        if (data.success) {
            document.getElementById('tx-id').textContent = data.transactionId;
            document.getElementById('tx-hash').textContent = data.transactionHash;
            document.getElementById('block-hash').textContent = data.blockHash;
            document.getElementById('result').style.display = 'block';
            
            document.getElementById('transaction-form').reset();
        } else {
            throw new Error(data.error || 'Transaction failed');
        }
    } catch (error) {
        console.error('Submit error:', error);
        document.getElementById('error').textContent = 
            'Error: ' + (error.message || 'Failed to submit transaction');
        document.getElementById('error').style.display = 'block';
    }
});

init();
