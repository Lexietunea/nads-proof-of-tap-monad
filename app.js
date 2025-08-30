// Plain JS app to interact with ProofOfTap contract
// ===== CONFIG =====
const CONTRACT_ADDRESS = "0x7f05f17d54467ff704911b2f15a3e252ed1555d3"; // paste deployed address
const EXPECT_CHAIN_ID_HEX = null; // e.g. "0x504" (1284) or whatever Monad testnet is; set to null to ignore

// Minimal ABI matching the provided contract
const ABI = [
  {"inputs":[],"name":"tap","outputs":[],"stateMutability":"nonpayable","type":"function"},
  {"inputs":[{"internalType":"address","name":"user","type":"address"}],"name":"tapsLeft","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},
  {"inputs":[{"internalType":"address","name":"","type":"address"}],"name":"tapData","outputs":[{"internalType":"uint256","name":"taps","type":"uint256"},{"internalType":"uint256","name":"lastReset","type":"uint256"}],"stateMutability":"view","type":"function"},
  {"anonymous":false,"inputs":[{"indexed":true,"internalType":"address","name":"user","type":"address"},{"indexed":false,"internalType":"uint256","name":"count","type":"uint256"}],"name":"Tapped","type":"event"}
];

let provider, signer, contract, userAddr;
const els = {
  connectBtn: document.getElementById('connectBtn'),
  tapBtn: document.getElementById('tapBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  status: document.getElementById('status'),
  left: document.getElementById('left'),
  addr: document.getElementById('addr'),
  reset: document.getElementById('reset'),
  log: document.getElementById('log'),
  netWarn: document.getElementById('netWarn'),
};

function log(msg){
  const time = new Date().toLocaleTimeString();
  els.log.innerHTML = `[${time}] ${msg}<br>` + els.log.innerHTML;
}

function fmtTimeLeft(seconds){
  if (seconds <= 0 || !isFinite(seconds)) return '0s';
  const h = Math.floor(seconds/3600);
  const m = Math.floor((seconds%3600)/60);
  const s = Math.floor(seconds%60);
  return `${h}h ${m}m ${s}s`;
}

async function connect(){
  if (!window.ethereum){
    els.status.textContent = 'No wallet found';
    log('Install a wallet like MetaMask or a Monad-compatible wallet.');
    return;
  }
  provider = new ethers.providers.Web3Provider(window.ethereum);
  const accounts = await provider.send('eth_requestAccounts', []);
  signer = provider.getSigner();
  userAddr = await signer.getAddress();
  contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

  els.addr.textContent = userAddr;
  els.status.textContent = 'Connected';
  els.tapBtn.disabled = false;
  els.refreshBtn.disabled = false;

  if (EXPECT_CHAIN_ID_HEX){
    const net = await provider.send('eth_chainId', []);
    if (net !== EXPECT_CHAIN_ID_HEX){
      els.netWarn.style.display = '';
      els.netWarn.textContent = `Warning: wallet on chainId ${net}, expected ${EXPECT_CHAIN_ID_HEX}. Switch to Monad testnet.`;
    } else {
      els.netWarn.style.display = 'none';
    }
  }

  provider.on('block', () => updateStats().catch(console.error));
  contract.on('Tapped', (who, count) => {
    if (who.toLowerCase() === userAddr.toLowerCase()){
      log(`Tapped! New count today: ${count.toString()}`);
      updateStats().catch(console.error);
    }
  });

  await updateStats();
}

async function updateStats(){
  if (!contract || !userAddr) return;
  try{
    const left = await contract.tapsLeft(userAddr);
    els.left.textContent = left.toString();

    const info = await contract.tapData(userAddr);
    const lastReset = info.lastReset ? Number(info.lastReset.toString()) : 0;
    const now = Math.floor(Date.now()/1000);
    const nextReset = lastReset + 24*60*60;
    const secs = Math.max(0, nextReset - now);
    els.reset.textContent = fmtTimeLeft(secs);
  } catch(err){
    els.status.textContent = 'Contract read error';
    log(`Read error: ${err.message}`);
  }
}

async function doTap(){
  if (!contract) return;
  try{
    els.tapBtn.disabled = true;
    els.status.textContent = 'Sending tx…';
    const tx = await contract.tap();
    log(`Tx sent: ${tx.hash}`);
    await tx.wait();
    els.status.textContent = 'Confirmed';
    await updateStats();
  } catch(err){
    els.status.textContent = 'Tx failed';
    log(`Error: ${err.message}`);
  } finally {
    els.tapBtn.disabled = false;
  }
}

els.connectBtn.addEventListener('click', connect);
els.tapBtn.addEventListener('click', doTap);
els.refreshBtn.addEventListener('click', updateStats);

if (window.ethereum){
  window.ethereum.request({ method: 'eth_accounts' }).then((accs)=>{
    if (accs && accs.length) connect();
  });
  window.ethereum.on && window.ethereum.on('accountsChanged', ()=>window.location.reload());
  window.ethereum.on && window.ethereum.on('chainChanged', ()=>window.location.reload());
}
