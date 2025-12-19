// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract SalesLedger {
    struct Transaction {
        uint256 id;
        string product;
        uint256 quantity;
        uint256 price;
        uint256 date;
        bytes32 txHash;
        address submittedBy;
    }

    Transaction[] private transactions;
    mapping(address => bool) public isFinance;
    mapping(address => bool) public isOwner;
    address public admin;

    event TransactionStored(uint256 indexed id, bytes32 txHash, address indexed submittedBy);
    event RoleGranted(address indexed account, string role);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    modifier onlyFinance() {
        require(isFinance[msg.sender], "Only Finance can perform this action");
        _;
    }

    modifier onlyOwner() {
        require(isOwner[msg.sender], "Only Owner can perform this action");
        _;
    }

    constructor() {
        admin = msg.sender;
        isOwner[msg.sender] = true;
    }

    function grantFinanceRole(address account) public onlyAdmin {
        isFinance[account] = true;
        emit RoleGranted(account, "Finance");
    }

    function grantOwnerRole(address account) public onlyAdmin {
        isOwner[account] = true;
        emit RoleGranted(account, "Owner");
    }

    function storeTransaction(
        string memory _product,
        uint256 _quantity,
        uint256 _price,
        uint256 _date
    ) public onlyFinance returns (uint256, bytes32) {
        bytes32 txHash = keccak256(
            abi.encodePacked(_product, _quantity, _price, _date, msg.sender, block.timestamp)
        );

        uint256 txId = transactions.length;
        
        transactions.push(Transaction({
            id: txId,
            product: _product,
            quantity: _quantity,
            price: _price,
            date: _date,
            txHash: txHash,
            submittedBy: msg.sender
        }));

        emit TransactionStored(txId, txHash, msg.sender);
        
        return (txId, txHash);
    }

    function getTransactions() public view onlyOwner returns (Transaction[] memory) {
        return transactions;
    }

    function getTransactionCount() public view returns (uint256) {
        return transactions.length;
    }

    function getTransaction(uint256 _id) public view returns (Transaction memory) {
        require(_id < transactions.length, "Transaction does not exist");
        return transactions[_id];
    }

    function verifyHash(
        uint256 _id,
        string memory _product,
        uint256 _quantity,
        uint256 _price,
        uint256 _date
    ) public view onlyOwner returns (bool) {
        require(_id < transactions.length, "Transaction does not exist");
        
        Transaction memory txn = transactions[_id];
        
        bytes32 computedHash = keccak256(
            abi.encodePacked(_product, _quantity, _price, _date, txn.submittedBy, block.timestamp)
        );

        return (computedHash == txn.txHash);
    }

    function verifyStoredHash(uint256 _id, bytes32 _hash) public view onlyOwner returns (bool) {
        require(_id < transactions.length, "Transaction does not exist");
        return (transactions[_id].txHash == _hash);
    }
}
