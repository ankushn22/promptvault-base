async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", await deployer.getAddress());

  const Factory = await ethers.getContractFactory("PromptVault");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();
  console.log("Deployed to:", contract.target);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
