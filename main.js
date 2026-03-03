import { onWalletChange, sendTransactions } from '@aboutcircles/miniapp-sdk';

// Game constants
const GRID_SIZE = 16;
const MINES_PER_CLICK = 10;
const PIXEL_COST_WEI = "3906250000000000"; // 1 CRC for full artwork (256 pixels)
const CRC_TOKEN_ADDRESS = "0x6520d117FB606C240Ef83A809B3820765015cbb6"; // Lift.ERC20 token address
const TREASURY_ADDRESS = "0x122832C93e7c7bD7191B960513583d1a85735942"; // Myself :)
const DEMO_MODE = false; // Testing only

// IPFS Configuration (Pinata)
// Get your free API keys from: https://pinata.cloud
const PINATA_API_KEY = "YOUR_PINATA_API_KEY"; // Replace with your key
const PINATA_SECRET_KEY = "YOUR_PINATA_SECRET_KEY"; // Replace with your secret
const ENABLE_AUTO_IPFS = false; // Set to true when API keys are configured

const IMAGE_TITLE = "The Starry Night, Vincent van Gogh, 1889";
const BUY_OPTIONS = [1, 5, 10, 25, 50];

const PIXELS = [
  ["#778376","#212d57","#4a596c","#23325a","#718589","#5e7179","#304476","#516089","#28386c","#334076","#3d4c77","#3d4f77","#243562","#4b5a88","#475981","#475f7d"],
  ["#586e88","#263363","#333a61","#263470","#44548f","#5a678a","#55627e","#3f4e87","#2c3979","#4c5a71","#788b7d","#445482","#344477","#4c618c","#779192","#a3ad6f"],
  ["#3b5190","#3c4c70","#64673d","#415281","#32407c","#44598c","#586884","#5e6e93","#506091","#4e6088","#465876","#374a7a","#455a89","#58739d","#95a689","#b8a83f"],
  ["#344786","#324681","#3f4e77","#485b93","#466180","#6a7e90","#667d9a","#5b6d8c","#8498bc","#58729c","#48578a","#78898a","#8a928f","#4f6b98","#899b8d","#afa143"],
  ["#6c82a1","#4d5c78","#56667b","#7e98ad","#6882a0","#51688c","#354e6e","#6179a6","#5e749d","#637a9a","#3f5682","#587794","#607ca1","#456297","#4e6490","#98a789"],
  ["#7087aa","#4c5b6f","#435468","#425b78","#828e82","#4f6687","#5f7694","#57708c","#7a92ba","#7287a9","#42557f","#425d7e","#466593","#52729a","#4a6b9c","#5e80b0"],
  ["#5e7992","#303739","#35465a","#32496c","#415e89","#6280a9","#5e7692","#3a5475","#485f86","#4f6488","#556d92","#506384","#4b6184","#55749e","#4a6c9c","#708bb3"],
  ["#93976a","#242a22","#384148","#517191","#8da0b0","#8598a6","#6580a4","#507191","#4e6586","#5d769f","#6077a1","#5f799d","#778eaa","#5c78a4","#748a96","#99a8a9"],
  ["#4b637b","#292921","#2f3b3b","#546e86","#b0b79b","#9ba47d","#5b718c","#566c8e","#466291","#5e7b9d","#577387","#738b9d","#687d9a","#5e7384","#9bad99","#607781"],
  ["#4d6b87","#1d201e","#1e2323","#42556e","#848f92","#92a09b","#6e828b","#546d83","#698189","#78909b","#748c94","#7a8888","#8497a0","#6a8089","#62737f","#242f4b"],
  ["#61798f","#191c1c","#22251e","#2b3542","#374850","#697f89","#5f7682","#587186","#6d8595","#556586","#465680","#2d3855","#3b466b","#32476f","#394b7c","#405381"],
  ["#455882","#1f2327","#1d1f1c","#1c201f","#18231e","#313b57","#2d4073","#324466","#435181","#43517f","#2f3c63","#3f4e80","#2d3f60","#445876","#4d6175","#63768d"],
  ["#2d3342","#20251f","#232623","#2d2f2c","#232525","#232d32","#293a47","#283a48","#2a3a4a","#44546e","#506679","#3e515c","#223a48","#4c6067","#3e4e68","#405165"],
  ["#2d362c","#272c28","#232623","#242522","#212421","#1e211e","#22292c","#212a26","#343b43","#4b5568","#303c54","#1d243d","#282b36","#3c414e","#2e394a","#293749"],
  ["#2d332c","#1f231f","#242625","#1d201d","#191b1a","#181a17","#1d2527","#1f2523","#343b46","#3e4147","#323235","#22232d","#1e2030","#39454b","#2e333d","#252b35"],
  ["#374235","#31382b","#222721","#1d2420","#181d1d","#1c1d1a","#232a21","#212a29","#2f3a3c","#3a4045","#212524","#2f3332","#4b525c","#212333","#1a1f2f","#161a27"]
];

const GRAY = "#4a4a4a";
const TOTAL_PIXELS = GRID_SIZE * GRID_SIZE;

// Game state
let revealed = Array(TOTAL_PIXELS).fill(false);
let mined = 0;
let won = false;
let userAddress = null;
let pendingPayment = false;
let pendingPixelCount = 0;
let paymentId = null;
let currentIpfsHash = null;
let crcBalance = null;
let walletSource = null;

// DOM elements
const statusEl = document.getElementById('status');
const gameView = document.getElementById('gameView');
const winView = document.getElementById('winView');
const canvasWrapper = document.getElementById('canvasWrapper');
const gameCanvas = document.getElementById('gameCanvas');
const revealCanvas = document.getElementById('revealCanvas');
const overlay = document.getElementById('overlay');
const mineBadge = document.getElementById('mineBadge');
const progressFill = document.getElementById('progressFill');
const crcBalanceEl = document.getElementById('crcBalance');
const minedCount = document.getElementById('minedCount');
const progressText = document.getElementById('progress');
const mineInfo = document.getElementById('mineInfo');
const buyButtons = document.getElementById('buyButtons');
const saveBtn = document.getElementById('saveBtn');
const topResetBtn = document.getElementById('topResetBtn');
const confettiContainer = document.getElementById('confettiContainer');
const ipfsInfo = document.getElementById('ipfsInfo');
const ipfsInfoWin = document.getElementById('ipfsInfoWin');

const ctx = gameCanvas.getContext('2d');
const revealCtx = revealCanvas.getContext('2d');

function setWalletAddress(address, source = 'unknown') {
  if (!address) {
    // Miniapp can emit null outside host context; do not wipe an injected wallet.
    if (source === 'miniapp' && walletSource === 'injected' && userAddress) {
      return;
    }
    userAddress = null;
    walletSource = null;
  } else {
    userAddress = address;
    walletSource = source;
  }

  if (userAddress) {
    if (statusEl) {
      statusEl.className = 'status connected';
      statusEl.innerHTML = 'Connected: <span class="addr">' + userAddress + '</span>';
    }
    updateCrcBalance();
    loadProgressFromIPFS();
  } else {
    if (statusEl) {
      statusEl.className = 'status disconnected';
      statusEl.textContent = DEMO_MODE ? 'Demo Mode - No wallet needed!' : 'Waiting for wallet connection...';
    }
    crcBalance = null;
  }
  updateUI();
}

async function syncInjectedWallet() {
  if (typeof window.ethereum === 'undefined') return;
  try {
    const accounts = await window.ethereum.request({ method: 'eth_accounts' });
    if (!userAddress && Array.isArray(accounts) && accounts[0]) {
      setWalletAddress(accounts[0], 'injected');
    }
  } catch (error) {
    console.warn('Failed to read injected wallet accounts:', error);
  }
}

// Wallet connection
onWalletChange((address) => {
  setWalletAddress(address, 'miniapp');
});

// Initialize buy buttons
function initBuyButtons() {
  buyButtons.innerHTML = '';
  const rowOne = document.createElement('div');
  rowOne.className = 'buy-row';
  const rowTwo = document.createElement('div');
  rowTwo.className = 'buy-row';
  const rowThree = document.createElement('div');
  rowThree.className = 'buy-row';

  BUY_OPTIONS.forEach((n, idx) => {
    const btn = document.createElement('button');
    btn.className = 'buy-btn';
    btn.textContent = `${n}`;
    btn.dataset.count = String(n);
    btn.onclick = () => buyPixels(n);
    if (idx < 3) {
      rowOne.appendChild(btn);
    } else {
      rowTwo.appendChild(btn);
    }
  });

  const buyAllBtn = document.createElement('button');
  buyAllBtn.className = 'buy-btn';
  buyAllBtn.textContent = 'Buy all';
  buyAllBtn.dataset.count = 'all';
  buyAllBtn.onclick = () => {
    const maxBuyable = TOTAL_PIXELS - getRevealedCount() - mined;
    if (maxBuyable > 0) {
      buyPixels(maxBuyable);
    }
  };
  rowThree.appendChild(buyAllBtn);

  buyButtons.appendChild(rowOne);
  buyButtons.appendChild(rowTwo);
  buyButtons.appendChild(rowThree);
}

function formatCRCBalance(balance) {
  if (balance === null) return '--';
  return balance.toFixed(2).replace(/\.00$/, '');
}

async function updateCrcBalance() {
  if (!userAddress || typeof window.ethereum === 'undefined') {
    crcBalance = null;
    updateUI();
    return;
  }

  try {
    const selector = '70a08231';
    const paddedAddress = userAddress.toLowerCase().replace('0x', '').padStart(64, '0');
    const data = `0x${selector}${paddedAddress}`;

    const raw = await window.ethereum.request({
      method: 'eth_call',
      params: [{ to: CRC_TOKEN_ADDRESS, data }, 'latest']
    });

    const balanceWei = BigInt(raw);
    crcBalance = Number(balanceWei) / 1e18;
  } catch (error) {
    console.warn('Failed to fetch CRC balance:', error);
    crcBalance = null;
  }

  updateUI();
}

// Encode ERC20 transfer calldata
function encodeTransferData(to, amount) {
  const selector = '0xa9059cbb';
  const paddedTo = to.toLowerCase().replace('0x', '').padStart(64, '0');
  const amountHex = BigInt(amount).toString(16).padStart(64, '0');
  return selector + paddedTo + amountHex;
}

// Buy pixels with CRC payment
async function buyPixels(count) {
  if (!userAddress && !DEMO_MODE) {
    alert('Please connect your wallet first');
    return;
  }

  if (pendingPayment) {
    alert('Payment already in progress. Please wait...');
    return;
  }

  const maxBuyable = TOTAL_PIXELS - getRevealedCount() - mined;
  const actual = Math.min(count, maxBuyable);

  if (actual <= 0) {
    alert('No more pixels to buy!');
    return;
  }

  pendingPayment = true;
  pendingPixelCount = actual;
  updateUI();

  try {
    if (DEMO_MODE) {
      // Demo mode - instant grant without payment
      console.log(`Demo mode: Granting ${actual} pixels without payment`);
      await new Promise(resolve => setTimeout(resolve, 500));
      mined += actual;
      updateUI();
      console.log(`✅ Granted ${actual} pixels in demo mode`);
    } else {
      // Real payment mode - send transaction via mini-app SDK
      const totalCostWei = (BigInt(PIXEL_COST_WEI) * BigInt(actual)).toString();

      console.log(`Initiating payment for ${actual} pixels`);
      console.log(`Total cost: ${totalCostWei} wei (${Number(totalCostWei) / 1e18} CRC)`);
      console.log(`From wallet: ${userAddress}`);
      console.log(`Token: ${CRC_TOKEN_ADDRESS}`);
      console.log(`Treasury: ${TREASURY_ADDRESS}`);

      const calldata = encodeTransferData(TREASURY_ADDRESS, totalCostWei);
      console.log(`Calldata: ${calldata}`);

      let txHash = null;
      try {
        const hashes = await sendTransactions([
          {
            to: CRC_TOKEN_ADDRESS,
            data: calldata,
            value: '0'
          }
        ]);
        txHash = hashes?.[0] || null;
      } catch (miniappError) {
        if (typeof window.ethereum === 'undefined') {
          throw miniappError;
        }
        txHash = await window.ethereum.request({
          method: 'eth_sendTransaction',
          params: [
            {
              from: userAddress,
              to: CRC_TOKEN_ADDRESS,
              data: calldata,
              value: '0x0'
            }
          ]
        });
      }

      console.log('✅ Payment successful! Transaction hash:', txHash);

      // Grant pixels after successful payment
      mined += actual;
      updateUI();
      updateCrcBalance();

      // Show success message
      if (statusEl) {
        statusEl.innerHTML = txHash
          ? `<span style="color:#4caf50;">✅ Payment confirmed!</span>
          <a href="https://gnosisscan.io/tx/${txHash}" target="_blank" style="margin-left:8px;font-size:11px;color:#4f46e5;">View TX</a>`
          : `<span style="color:#4caf50;">✅ Payment confirmed!</span>`;
      }
      setTimeout(() => {
        if (userAddress && statusEl) {
          statusEl.className = 'status connected';
        }
      }, 5000);
    }
  } catch (error) {
    console.error('Payment failed:', error);

    // Better error messages
    let errorMsg = 'Payment failed: ';
    if (error.message.includes('User rejected')) {
      errorMsg += 'Transaction was rejected';
    } else if (error.message.includes('insufficient')) {
      errorMsg += 'Insufficient CRC balance. You may need more CRC tokens.';
    } else {
      errorMsg += error.message;
    }

    alert(errorMsg);
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#f44336;">❌ ${errorMsg}</span>`;
    }
    setTimeout(() => {
      if (userAddress && statusEl) {
        statusEl.className = 'status connected';
      }
    }, 5000);
  } finally {
    pendingPayment = false;
    pendingPixelCount = 0;
    updateUI();
  }
}

// Cancel pending payment
function cancelPayment() {
  if (pendingPayment) {
    pendingPayment = false;
    pendingPixelCount = 0;
    updateUI();
    console.log('Payment cancelled');
  }
}

// Get revealed pixel count
function getRevealedCount() {
  return revealed.filter(Boolean).length;
}

// Calculate progress
function getProgress() {
  return Math.round((getRevealedCount() / TOTAL_PIXELS) * 100);
}

// ==================== IPFS STORAGE ====================

// Create progress data for sharing/storage
function createProgressData() {
  return {
    version: "1.0",
    timestamp: Date.now(),
    userAddress: userAddress,
    gridSize: GRID_SIZE,
    revealed: revealed,
    revealedCount: getRevealedCount(),
    totalPixels: TOTAL_PIXELS,
    progressPercentage: getProgress(),
    mined: mined,
    won: won,
    imageTitle: IMAGE_TITLE
  };
}

// Save progress to IPFS (and localStorage as backup)
async function saveProgressToIPFS() {
  try {
    const progressData = createProgressData();
    const jsonString = JSON.stringify(progressData, null, 2);

    console.log('📦 Progress Data for IPFS:');
    console.log(`   📊 Progress: ${progressData.progressPercentage}%`);
    console.log(`   🎨 Revealed: ${progressData.revealedCount}/${progressData.totalPixels} pixels`);
    console.log(`   👤 User: ${progressData.userAddress}`);
    console.log(`   ⏰ Timestamp: ${new Date(progressData.timestamp).toLocaleString()}`);

    // Save to localStorage as backup
    const storageKey = `pixelize-progress-${userAddress || 'anonymous'}`;
    localStorage.setItem(storageKey, jsonString);
    console.log(`✅ Saved to localStorage: ${storageKey}`);

    // Automatic IPFS upload with Pinata
    if (ENABLE_AUTO_IPFS && PINATA_API_KEY !== 'YOUR_PINATA_API_KEY') {
      try {
        console.log('📤 Uploading to IPFS via Pinata...');

        const blob = new Blob([jsonString], { type: 'application/json' });
        const formData = new FormData();
        formData.append('file', blob, `pixelize-${userAddress || 'anonymous'}-${Date.now()}.json`);

        // Add metadata
        const metadata = JSON.stringify({
          name: `Pixelize Progress - ${progressData.progressPercentage}%`,
          keyvalues: {
            user: userAddress || 'anonymous',
            progress: progressData.progressPercentage,
            timestamp: progressData.timestamp
          }
        });
        formData.append('pinataMetadata', metadata);

        const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
          method: 'POST',
          headers: {
            'pinata_api_key': PINATA_API_KEY,
            'pinata_secret_api_key': PINATA_SECRET_KEY
          },
          body: formData
        });

        if (!response.ok) {
          throw new Error(`Pinata API error: ${response.status}`);
        }

        const result = await response.json();
        currentIpfsHash = result.IpfsHash;

        console.log(`✅ Uploaded to IPFS successfully!`);
        console.log(`   📌 Hash: ${currentIpfsHash}`);
        console.log(`   🔗 IPFS URL: ipfs://${currentIpfsHash}`);
        console.log(`   🌐 Gateway: https://gateway.pinata.cloud/ipfs/${currentIpfsHash}`);
        console.log(`   🌐 Public: https://ipfs.io/ipfs/${currentIpfsHash}`);

        // Store hash in localStorage
        localStorage.setItem(`pixelize-ipfs-${userAddress || 'anonymous'}`, currentIpfsHash);

        // Show notification in UI
        if (statusEl) {
          const originalContent = statusEl.innerHTML;
          statusEl.innerHTML = `<span style="color:#4f46e5;">📌 Saved to IPFS: ${currentIpfsHash.substring(0, 10)}...</span>`;
          setTimeout(() => {
            statusEl.innerHTML = originalContent;
          }, 3000);
        }

        return {
          ...progressData,
          ipfsHash: currentIpfsHash,
          ipfsUrl: `ipfs://${currentIpfsHash}`,
          gatewayUrl: `https://gateway.pinata.cloud/ipfs/${currentIpfsHash}`
        };
      } catch (uploadError) {
        console.error('❌ IPFS upload failed:', uploadError);
        console.log('💾 Progress saved to localStorage only');
      }
    } else if (!ENABLE_AUTO_IPFS) {
      console.log('ℹ️ Auto-IPFS disabled. Set ENABLE_AUTO_IPFS = true to enable');
      console.log('📄 JSON Data (copy to upload manually):');
      console.log(jsonString);
    } else {
      console.log('⚠️ IPFS upload skipped: API keys not configured');
      console.log('📝 Add your Pinata API keys to enable auto-upload');
      console.log('📄 JSON Data (copy to upload manually):');
      console.log(jsonString);
    }

    return progressData;
  } catch (error) {
    console.error('❌ Failed to save progress:', error);
    return null;
  }
}

// Load progress from IPFS or localStorage
async function loadProgressFromIPFS(ipfsHashOrUrl) {
  try {
    let data = null;

    // Try loading from IPFS hash
    if (ipfsHashOrUrl) {
      const hash = ipfsHashOrUrl.replace('ipfs://', '');
      const url = `https://ipfs.io/ipfs/${hash}`;
      console.log(`📥 Loading from IPFS: ${url}`);

      const response = await fetch(url);
      data = await response.json();

      console.log(`✅ Loaded from IPFS: ${data.progressPercentage}% complete`);
    }

    // Fallback: load from localStorage
    if (!data && userAddress) {
      const storageKey = `pixelize-progress-${userAddress}`;
      const stored = localStorage.getItem(storageKey);

      if (stored) {
        data = JSON.parse(stored);
        console.log(`✅ Loaded from localStorage: ${data.progressPercentage}% complete`);
      }
    }

    // Restore game state
    if (data) {
      revealed = data.revealed;
      mined = data.mined || 0;
      won = data.won || false;

      drawCanvas();
      updateUI();

      if (won) {
        showWinScreen();
      }

      return data;
    }

    console.log('ℹ️ No saved progress found');
    return null;
  } catch (error) {
    console.error('❌ Failed to load progress:', error);
    return null;
  }
}

// Download progress as JSON file
function downloadProgressJSON() {
  const progressData = createProgressData();
  const jsonString = JSON.stringify(progressData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `pixelize-progress-${userAddress || 'anonymous'}-${Date.now()}.json`;
  a.click();

  URL.revokeObjectURL(url);
  console.log('✅ Progress JSON downloaded');
}

// Get shareable data
function getShareableData() {
  const data = createProgressData();
  return {
    ipfsHash: currentIpfsHash,
    ipfsUrl: currentIpfsHash ? `ipfs://${currentIpfsHash}` : null,
    gatewayUrl: currentIpfsHash ? `https://ipfs.io/ipfs/${currentIpfsHash}` : null,
    progress: data.progressPercentage,
    data: data
  };
}

// ==================== END IPFS STORAGE ====================

// Draw game canvas
function drawCanvas() {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const idx = r * GRID_SIZE + c;
      ctx.fillStyle = revealed[idx] ? PIXELS[r][c] : GRAY;
      ctx.fillRect(c, r, 1, 1);
    }
  }
}

// Draw full reveal canvas
function drawRevealCanvas() {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      revealCtx.fillStyle = PIXELS[r][c];
      revealCtx.fillRect(c, r, 1, 1);
    }
  }
}

// Play mine sound
function playMineSound() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(80, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.8, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
  } catch (e) {
    console.log('Audio not supported');
  }
}

// Trigger shake animation
function triggerShake() {
  const frames = [0, -7, 7, -6, 6, -5, 5, -4, 4, -2, 2, -1, 0];
  let i = 0;
  const interval = setInterval(() => {
    canvasWrapper.style.transform = `translateX(${frames[i]}px)`;
    i++;
    if (i >= frames.length) {
      canvasWrapper.style.transform = 'translateX(0)';
      clearInterval(interval);
    }
  }, 30);
}

// Create confetti particles
function createConfetti(x, y, color, count = 6) {
  const particles = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 120;
    const particle = document.createElement('div');
    particle.className = 'confetti-particle';
    particle.style.left = x + 'px';
    particle.style.top = y + 'px';
    particle.style.width = (8 + Math.random() * 10) + 'px';
    particle.style.height = (8 + Math.random() * 10) + 'px';
    particle.style.background = color;
    particle.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    particle.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
    particle.style.animationDuration = (0.4 + Math.random() * 0.4) + 's';
    confettiContainer.appendChild(particle);
    particles.push(particle);
  }
  setTimeout(() => {
    particles.forEach(p => p.remove());
  }, 900);
}

// Create win confetti
function createWinConfetti() {
  const IMAGE_COLORS = PIXELS.flat();
  for (let i = 0; i < 180; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 120 + Math.random() * 220;
    const particle = document.createElement('div');
    particle.className = 'confetti-particle';
    particle.style.left = (10 + Math.random() * 80) + '%';
    particle.style.top = (10 + Math.random() * 80) + '%';
    particle.style.width = (7 + Math.random() * 10) + 'px';
    particle.style.height = (7 + Math.random() * 10) + 'px';
    particle.style.background = IMAGE_COLORS[Math.floor(Math.random() * IMAGE_COLORS.length)];
    particle.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    particle.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
    particle.style.animationDuration = (0.6 + Math.random() * 0.7) + 's';
    confettiContainer.appendChild(particle);
  }
  setTimeout(() => {
    confettiContainer.innerHTML = '';
  }, 2000);
}

// Handle canvas click (mine pixels)
function handleCanvasClick(e) {
  if (won || mined <= 0) return;

  const toReveal = Math.min(MINES_PER_CLICK, mined);
  const hidden = [];
  for (let i = 0; i < TOTAL_PIXELS; i++) {
    if (!revealed[i]) hidden.push(i);
  }

  if (hidden.length === 0) return;

  // Pick random hidden pixels
  const picks = hidden.sort(() => Math.random() - 0.5).slice(0, toReveal);
  picks.forEach(idx => revealed[idx] = true);

  mined -= toReveal;
  drawCanvas();
  triggerShake();
  playMineSound();

  // Create confetti for revealed pixels
  const rect = canvasWrapper.getBoundingClientRect();
  picks.forEach(idx => {
    const row = Math.floor(idx / GRID_SIZE);
    const col = idx % GRID_SIZE;
    const px = rect.left + (col / GRID_SIZE) * rect.width + rect.width / GRID_SIZE / 2;
    const py = rect.top + (row / GRID_SIZE) * rect.height + rect.height / GRID_SIZE / 2;
    createConfetti(px, py, PIXELS[row][col], 6);
  });

  updateUI();

  // Auto-save progress to IPFS after revealing pixels
  saveProgressToIPFS();

  // Check for win
  if (getRevealedCount() === TOTAL_PIXELS) {
    setTimeout(() => {
      won = true;
      showWinScreen();
      saveProgressToIPFS(); // Save final state
    }, 300);
  }
}

// Show win screen
function showWinScreen() {
  gameView.style.display = 'none';
  winView.style.display = 'block';
  drawRevealCanvas();

  setTimeout(() => createWinConfetti(), 200);
  setTimeout(() => createWinConfetti(), 600);
  setTimeout(() => createWinConfetti(), 1300);
}

function resetDemoProgress() {
  revealed = Array(TOTAL_PIXELS).fill(false);
  mined = 0;
  won = false;
  pendingPayment = false;
  pendingPixelCount = 0;
  currentIpfsHash = null;

  const storageUsers = new Set([userAddress || 'anonymous', 'anonymous']);
  storageUsers.forEach((u) => {
    localStorage.removeItem(`pixelize-progress-${u}`);
    localStorage.removeItem(`pixelize-ipfs-${u}`);
  });

  confettiContainer.innerHTML = '';
  gameView.style.display = 'block';
  winView.style.display = 'none';
  drawCanvas();
  updateUI();
}

// Update UI
function updateUI() {
  const canMine = mined > 0 && !won;
  const progress = getProgress();

  crcBalanceEl.textContent = formatCRCBalance(crcBalance);
  minedCount.textContent = mined;
  progressText.textContent = progress;
  progressFill.style.width = progress + '%';
  if (topResetBtn) {
    topResetBtn.classList.toggle('visible', won);
  }

  if (canMine) {
    canvasWrapper.classList.add('can-mine');
    overlay.style.display = 'none';
    mineBadge.style.display = 'block';
  } else {
    canvasWrapper.classList.remove('can-mine');
    overlay.style.display = 'flex';
    mineBadge.style.display = 'none';
  }

  if (pendingPayment) {
    mineInfo.innerHTML = `⏳ Processing payment for ${pendingPixelCount} pixels...`;
  } else if (mined > 0) {
    mineInfo.textContent = `${mined} pixel${mined !== 1 ? 's' : ''} ready — click the image!`;
  } else {
    mineInfo.textContent = '';
  }

  // Disable buy buttons if payment pending or game won
  const buttons = buyButtons.querySelectorAll('button');
  buttons.forEach((btn) => {
    const countAttr = btn.dataset.count;
    const maxBuyable = TOTAL_PIXELS - getRevealedCount() - mined;
    const isAllButton = countAttr === 'all';
    const count = isAllButton ? maxBuyable : Number(countAttr);
    btn.disabled = pendingPayment || won || count <= 0 || count > maxBuyable || (!userAddress && !DEMO_MODE);
  });

  // Update IPFS info display
  if (ipfsInfo) {
    if (currentIpfsHash) {
      ipfsInfo.innerHTML = `
        📌 <a href="https://gateway.pinata.cloud/ipfs/${currentIpfsHash}" target="_blank" style="color:#4f46e5;text-decoration:none;">
          View on IPFS
        </a>
        <span style="color:#6677aa;">• ${currentIpfsHash.substring(0, 8)}...</span>
      `;
    } else if (ENABLE_AUTO_IPFS && progress > 0) {
      ipfsInfo.textContent = '⏳ Will save to IPFS on next update...';
    } else {
      ipfsInfo.textContent = '';
    }
  }

  // Update win screen IPFS info
  if (ipfsInfoWin && won && currentIpfsHash) {
    ipfsInfoWin.innerHTML = `
      <div style="padding:12px;background:rgba(79,70,229,0.1);border-radius:8px;">
        <div style="margin-bottom:8px;color:#a0b4ff;">📌 Saved to IPFS</div>
        <a href="https://gateway.pinata.cloud/ipfs/${currentIpfsHash}" target="_blank"
           style="color:#4f46e5;text-decoration:none;font-family:monospace;font-size:11px;">
          ${currentIpfsHash}
        </a>
        <div style="margin-top:8px;">
          <a href="https://ipfs.io/ipfs/${currentIpfsHash}" target="_blank" style="color:#6677aa;font-size:10px;margin-right:12px;">Public Gateway</a>
          <button onclick="navigator.clipboard.writeText('${currentIpfsHash}')"
                  style="padding:4px 8px;font-size:10px;cursor:pointer;background:#1e2540;color:#a0b4ff;border:1px solid #3a4a7a;border-radius:4px;">
            Copy Hash
          </button>
        </div>
      </div>
    `;
  }
}

// Download image with IPFS upload
async function downloadImage() {
  // Create high-res version
  const bigCanvas = document.createElement('canvas');
  bigCanvas.width = 320;
  bigCanvas.height = 320;
  const bigCtx = bigCanvas.getContext('2d');
  bigCtx.imageSmoothingEnabled = false;
  bigCtx.drawImage(revealCanvas, 0, 0, 320, 320);

  // Download
  const dataUrl = bigCanvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = 'pixelize-avatar-' + Date.now() + '.png';
  a.click();

  // TODO: Upload to IPFS
  // For now, just log - IPFS integration would need a pinning service
  console.log('Image ready for IPFS upload. Data URL length:', dataUrl.length);
  alert('Avatar saved! IPFS upload coming soon...');
}

// Initialize
initBuyButtons();
drawCanvas();
updateUI();
syncInjectedWallet();

if (typeof window.ethereum !== 'undefined') {
  window.ethereum.on('accountsChanged', (accounts) => {
    const nextAddress = Array.isArray(accounts) && accounts.length > 0 ? accounts[0] : null;
    setWalletAddress(nextAddress, 'injected');
  });
}

// Event listeners
canvasWrapper.addEventListener('click', handleCanvasClick);
saveBtn.addEventListener('click', downloadImage);
if (topResetBtn) {
  topResetBtn.addEventListener('click', resetDemoProgress);
}

// Make IPFS functions globally accessible for console use
window.saveProgressToIPFS = saveProgressToIPFS;
window.loadProgressFromIPFS = loadProgressFromIPFS;
window.downloadProgressJSON = downloadProgressJSON;
window.getShareableData = getShareableData;
window.getProgress = getProgress;
window.getRevealedCount = getRevealedCount;
window.resetDemoProgress = resetDemoProgress;

// Log helper message
console.log(`
🎨 Pixelize IPFS Helper Functions Available:

   saveProgressToIPFS()       - Save current progress
   loadProgressFromIPFS(hash) - Load from IPFS hash
   downloadProgressJSON()     - Download progress as JSON
   getShareableData()         - Get shareable progress data
   getProgress()              - Get completion percentage
   getRevealedCount()         - Get number of revealed pixels

Example:
   await saveProgressToIPFS()
   await loadProgressFromIPFS('QmXxx...')
   downloadProgressJSON()
`);
