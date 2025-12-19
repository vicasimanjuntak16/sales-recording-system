const API_URL = 'http://localhost:3000';

let userAddress = null;
let userRole = null;

async function checkMetaMask() {
    if (typeof window.ethereum !== 'undefined') {
        document.getElementById('metamask-status').innerHTML = 
            '<p style="color: green;">MetaMask is installed!</p>';
        return true;
    } else {
        document.getElementById('metamask-status').innerHTML = 
            '<p style="color: red;">Please install MetaMask: <a href="https://metamask.io" target="_blank">metamask.io</a></p>';
        return false;
    }
}

async function connectMetaMask() {
    try {
        document.getElementById('connect-btn').disabled = true;
        document.getElementById('connect-btn').textContent = 'Connecting...';
        
        const accounts = await window.ethereum.request({ 
            method: 'eth_requestAccounts' 
        });
        
        userAddress = accounts[0];
        
        const response = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ address: userAddress })
        });

        const data = await response.json();
        
        if (data.success) {
            userRole = data.role;
            
            if (userRole === 'finance') {
                document.getElementById('metamask-status').innerHTML = 
                    '<p style="color: green;">✓ Connected! Redirecting to Finance Dashboard...</p>';
                setTimeout(() => {
                    window.location.href = 'finance.html';
                }, 800);
            } else if (userRole === 'owner') {
                document.getElementById('metamask-status').innerHTML = 
                    '<p style="color: green;">✓ Connected! Redirecting to Owner Dashboard...</p>';
                setTimeout(() => {
                    window.location.href = 'owner.html';
                }, 800);
            } else {
                document.getElementById('metamask-status').innerHTML = 
                    '<p style="color: orange;">⚠ Account connected but no role assigned. Contact admin.</p>';
                document.getElementById('connect-btn').disabled = false;
                document.getElementById('connect-btn').textContent = 'Connect MetaMask';
            }
        }
    } catch (error) {
        console.error('Connection error:', error);
        document.getElementById('metamask-status').innerHTML = 
            '<p style="color: red;">✗ Failed to connect: ' + error.message + '</p>';
        document.getElementById('connect-btn').disabled = false;
        document.getElementById('connect-btn').textContent = 'Connect MetaMask';
    }
}

document.getElementById('connect-btn').addEventListener('click', connectMetaMask);

checkMetaMask();
