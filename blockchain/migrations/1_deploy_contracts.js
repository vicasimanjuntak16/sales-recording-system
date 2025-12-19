const SalesLedger = artifacts.require("SalesLedger");

module.exports = function (deployer) {
  deployer.deploy(SalesLedger);
};
