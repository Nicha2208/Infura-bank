(function () {
  "use strict";

  const BANK_ABI = [
    "function deposit() payable",
    "function withdraw(uint256 amount)",
    "function checkBlance() view returns (uint256 balance)",
    "event Deposit(address indexed depositor, uint256 amount)",
    "event Withdraw(address indexed owner, uint256 amount)",
  ];

  const INFURA_SEPOLIA_URL = "https://sepolia.infura.io/v3/c352b5c6ca074ceb879c531bada4fbe6";
  const BANK_CONTRACT_ADDRESS = "0xc046117f55e646461f3a233fc3b020a43fc8d39d";

  const STORAGE_KEYS = {
    contract: "chainbank.contractAddress",
    studentId: "chainbank.studentId",
    studentName: "chainbank.studentName",
  };

  const EXPLORER_URLS = {
    "1": "https://etherscan.io/tx/",
    "11155111": "https://sepolia.etherscan.io/tx/",
  };

  const elements = {
    connectButton: document.getElementById("connect-button"),
    connectLabel: document.getElementById("connect-label"),
    networkLabel: document.getElementById("network-label"),
    networkDot: document.querySelector(".network-indicator .status-dot"),
    walletAddress: document.getElementById("wallet-address"),
    contractAddressDisplay: document.getElementById("contract-address-display"),
    balanceValue: document.getElementById("balance-value"),
    balanceUpdated: document.getElementById("balance-updated"),
    checkBalanceButton: document.getElementById("check-balance-button"),
    depositForm: document.getElementById("deposit-form"),
    withdrawForm: document.getElementById("withdraw-form"),
    studentNameDisplay: document.getElementById("student-name-display"),
    studentIdDisplay: document.getElementById("student-id-display"),
    profileDialog: document.getElementById("profile-dialog"),
    profileForm: document.getElementById("profile-form"),
    studentIdInput: document.getElementById("student-id-input"),
    studentNameInput: document.getElementById("student-name-input"),
    contractDialog: document.getElementById("contract-dialog"),
    contractForm: document.getElementById("contract-form"),
    contractAddressInput: document.getElementById("contract-address-input"),
    activityList: document.getElementById("activity-list"),
    toastRegion: document.getElementById("toast-region"),
    verifyInfuraBtn: document.getElementById("verifyInfuraBtn"),
    infuraStatus: document.getElementById("infuraStatus"),
    infuraStatusDot: document.getElementById("infuraStatusDot"),
    infuraBlockNumber: document.getElementById("infuraBlockNumber"),
    infuraReadBalance: document.getElementById("infuraReadBalance"),
    lookupAddress: document.getElementById("lookupAddress"),
    lookupAddressBtn: document.getElementById("lookupAddressBtn"),
    copyRpcButton: document.getElementById("copy-rpc-button"),
  };

  let provider;
  let signer;
  let contract;
  let account;
  let chainId;
  let busy = false;
  let toastTimer;

  async function verifyInfuraConnection() {
    elements.infuraStatus.textContent = "กำลังเชื่อมต่อ Infura...";
    elements.infuraStatusDot.classList.remove("is-live");

    try {
      const infuraProvider = new window.ethers.JsonRpcProvider(INFURA_SEPOLIA_URL);
      
      const [network, blockNumber] = await Promise.all([
        infuraProvider.getNetwork(),
        infuraProvider.getBlockNumber()
      ]);

      elements.infuraBlockNumber.textContent = "#" + blockNumber.toString() + " (Chain ID: " + network.chainId.toString() + ")";

      if (BANK_CONTRACT_ADDRESS && window.ethers.isAddress(BANK_CONTRACT_ADDRESS)) {
        const bytecode = await infuraProvider.getCode(BANK_CONTRACT_ADDRESS);
        const hasContract = bytecode && bytecode !== "0x";
        elements.infuraReadBalance.textContent = hasContract
          ? "พบ Contract บน Sepolia แล้ว ✓"
          : "ไม่พบ Contract ที่ Address นี้บน Sepolia";
      } else {
        elements.infuraReadBalance.textContent = "Contract address ไม่ถูกต้อง";
      }

      elements.infuraStatus.textContent = "ยืนยันแล้ว: เชื่อมต่อ Infura Sepolia สำเร็จ ✓";
      elements.infuraStatusDot.classList.add("is-live");
      showToast("เชื่อมต่อ Infura Sepolia สำเร็จ", "success");
      console.log("[Infura Verified]", {
        rpc: INFURA_SEPOLIA_URL,
        chainId: network.chainId.toString(),
        blockNumber: blockNumber.toString(),
        contractAddress: BANK_CONTRACT_ADDRESS
      });
    } catch (error) {
      elements.infuraStatus.textContent = "เชื่อมต่อ Infura ไม่สำเร็จ: " + (error.reason || error.message);
      showToast("เชื่อมต่อ Infura ไม่สำเร็จ: " + (error.reason || error.message), "error");
      console.error("[Infura Error]", error);
    }
  }

  async function lookupAddressBalance() {
    const addressInput = elements.lookupAddress.value.trim();
    if (!addressInput) {
      showToast("กรุณากรอก Address", "error");
      return;
    }

    if (!window.ethers.isAddress(addressInput)) {
      showToast("Address ไม่ถูกต้อง", "error");
      return;
    }

    if (!BANK_CONTRACT_ADDRESS || !window.ethers.isAddress(BANK_CONTRACT_ADDRESS)) {
      showToast("Contract address ไม่ถูกต้อง", "error");
      return;
    }

    setBusy(true);
    try {
      const infuraProvider = new window.ethers.JsonRpcProvider(INFURA_SEPOLIA_URL);
      const infuraBankContract = new window.ethers.Contract(
        BANK_CONTRACT_ADDRESS,
        BANK_ABI,
        infuraProvider
      );

      const balWei = await infuraBankContract.checkBlance.staticCall({ from: addressInput });
      const balEth = Number(window.ethers.formatEther(balWei)).toLocaleString(
        "en-US",
        { maximumFractionDigits: 6 }
      );
      elements.infuraReadBalance.textContent = balEth + " ETH (" + balWei.toString() + " Wei)";
      showToast("ค้นหาสำเร็จ: " + balEth + " ETH", "success");
    } catch (error) {
      elements.infuraReadBalance.textContent = "ค้นหาไม่สำเร็จ: " + (error.reason || error.message);
      showToast("ค้นหาไม่สำเร็จ: " + getErrorMessage(error), "error");
      console.error("[Infura Lookup Error]", error);
    } finally {
      setBusy(false);
    }
  }

  async function copyRpcUrl() {
    const rpcUrl = elements.lookupAddress.value || INFURA_SEPOLIA_URL;
    try {
      await navigator.clipboard.writeText(INFURA_SEPOLIA_URL);
      showToast("คัดลอก RPC URL แล้ว ✓", "success");
    } catch (error) {
      showToast("คัดลอกไม่สำเร็จ", "error");
    }
  }

  function getErrorMessage(error) {
    if (error && (error.code === 4001 || error.code === "ACTION_REJECTED")) {
      return "คุณปฏิเสธคำขอใน MetaMask";
    }

    const message = error && (error.shortMessage || error.reason || error.message);
    if (typeof message === "string" && message.trim()) {
      return message.replace(/^execution reverted:?\s*/i, "").slice(0, 260);
    }

    return "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ โปรดลองอีกครั้ง";
  }

  function showToast(message, type) {
    const toast = document.createElement("div");
    toast.className = "toast " + (type || "");
    toast.textContent = message;
    elements.toastRegion.replaceChildren(toast);
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.remove();
    }, 6500);
  }

  function shortenedAddress(address) {
    if (!address || address.length < 12) {
      return address || "";
    }
    return address.slice(0, 6) + "…" + address.slice(-4);
  }

  function setBusy(isBusy) {
    busy = isBusy;
    updateActionButtons();
  }

  function updateActionButtons() {
    const canTransact = Boolean(account && contract && !busy);
    elements.checkBalanceButton.disabled = !canTransact;
    elements.depositForm.querySelector('button[type="submit"]').disabled = !canTransact;
    elements.withdrawForm.querySelector('button[type="submit"]').disabled = !canTransact;
  }

  function updateWalletDisplay() {
    elements.walletAddress.textContent = account ? shortenedAddress(account) : "ยังไม่ได้เชื่อมต่อ";
    elements.walletAddress.title = account || "";
    elements.connectLabel.textContent = account ? shortenedAddress(account) : "เชื่อมต่อ MetaMask";
    elements.networkLabel.textContent = chainId ? "Chain ID " + BigInt(chainId).toString() : "ยังไม่เชื่อมต่อ";
    elements.networkDot.classList.toggle("is-live", Boolean(account));
    updateActionButtons();
  }

  function bindContract() {
    const address = localStorage.getItem(STORAGE_KEYS.contract);
    elements.contractAddressDisplay.textContent = address ? shortenedAddress(address) : "ยังไม่ได้ตั้งค่า";
    elements.contractAddressDisplay.title = address || "";
    contract = null;

    if (provider && signer && address && window.ethers.isAddress(address)) {
      contract = new window.ethers.Contract(address, BANK_ABI, signer);
    }

    updateActionButtons();
    if (!contract) {
      elements.balanceValue.textContent = "—";
      elements.balanceUpdated.textContent = address
        ? "เชื่อมต่อ MetaMask เพื่ออ่านยอดเงิน"
        : "เชื่อมต่อกระเป๋าและตั้งค่าสัญญาเพื่อเริ่มต้น";
    }
  }

  async function refreshNetwork() {
    if (!provider) {
      return;
    }

    const network = await provider.getNetwork();
    chainId = network.chainId;
    elements.networkLabel.textContent = network.name && network.name !== "unknown"
      ? network.name + " (" + chainId.toString() + ")"
      : "Chain ID " + chainId.toString();
  }

  async function connectWallet() {
    if (!window.ethereum) {
      showToast("ไม่พบ MetaMask กรุณาติดตั้งส่วนขยาย MetaMask แล้วเปิดหน้านี้ใหม่", "error");
      return;
    }

    if (!window.ethers) {
      showToast("โหลด ethers.js ไม่สำเร็จ ตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วรีเฟรชหน้า", "error");
      return;
    }

    setBusy(true);
    try {
      provider = new window.ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      signer = await provider.getSigner();
      account = await signer.getAddress();
      await refreshNetwork();
      bindContract();
      updateWalletDisplay();
      showToast("เชื่อมต่อ MetaMask สำเร็จ", "success");

      if (contract) {
        await checkBalance();
      }
    } catch (error) {
      showToast("เชื่อมต่อกระเป๋าไม่สำเร็จ: " + getErrorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  async function checkBalance() {
    if (!contract) {
      showToast("กรุณาเชื่อมต่อ MetaMask และตั้งค่า Contract address ก่อน", "error");
      return;
    }

    setBusy(true);
    try {
      const balance = await contract.checkBlance();
      elements.balanceValue.textContent = Number(window.ethers.formatEther(balance)).toLocaleString(
        "en-US",
        { maximumFractionDigits: 6 },
      );
      elements.balanceUpdated.textContent = "อัปเดตเมื่อ " + new Date().toLocaleTimeString("th-TH");
    } catch (error) {
      showToast("อ่านยอดเงินไม่สำเร็จ: " + getErrorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  function parseAmount(rawAmount) {
    const amountText = rawAmount.trim();
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(amountText)) {
      throw new Error("กรุณากรอกจำนวน ETH เป็นตัวเลขที่ถูกต้อง");
    }

    const amount = window.ethers.parseEther(amountText);
    if (amount <= 0n) {
      throw new Error("จำนวนเงินต้องมากกว่า 0 ETH");
    }
    return amount;
  }

  function addActivity(type, amount, transactionHash) {
    const emptyState = elements.activityList.querySelector(".empty-activity");
    if (emptyState) {
      emptyState.remove();
    }

    const item = document.createElement("div");
    item.className = "activity-item";

    const icon = document.createElement("span");
    icon.className = "activity-type-icon " + type;
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = type === "deposit" ? "↓" : "↑";

    const copy = document.createElement("div");
    copy.className = "activity-copy";
    const title = document.createElement("strong");
    title.textContent = type === "deposit" ? "ฝากเงินสำเร็จ" : "ถอนเงินสำเร็จ";
    const hash = document.createElement("span");
    hash.textContent = shortenedAddress(transactionHash);
    hash.title = transactionHash;
    copy.append(title, hash);

    const amountLabel = document.createElement("span");
    amountLabel.className = "activity-amount";
    amountLabel.textContent = (type === "deposit" ? "+" : "−") + Number(
      window.ethers.formatEther(amount),
    ).toLocaleString("en-US", { maximumFractionDigits: 6 }) + " ETH";

    item.append(icon, copy, amountLabel);
    const explorerUrl = EXPLORER_URLS[String(chainId)];
    if (explorerUrl) {
      const explorerLink = document.createElement("a");
      explorerLink.className = "activity-link";
      explorerLink.href = explorerUrl + encodeURIComponent(transactionHash);
      explorerLink.target = "_blank";
      explorerLink.rel = "noopener noreferrer";
      explorerLink.setAttribute("aria-label", "ดูธุรกรรมบน block explorer");
      explorerLink.textContent = "↗";
      item.append(explorerLink);
    }

    elements.activityList.prepend(item);
  }

  async function submitTransaction(type, rawAmount) {
    if (!contract) {
      showToast("กรุณาเชื่อมต่อ MetaMask และตั้งค่า Contract address ก่อน", "error");
      return;
    }

    let amount;
    try {
      amount = parseAmount(rawAmount);
    } catch (error) {
      showToast(error.message, "error");
      return;
    }

    setBusy(true);
    try {
      const transaction = type === "deposit"
        ? await contract.deposit({ value: amount })
        : await contract.withdraw(amount);
      showToast("ส่งธุรกรรมแล้ว กำลังรอการยืนยันจากเครือข่าย…", "");
      const receipt = await transaction.wait();
      if (!receipt || receipt.status !== 1) {
        throw new Error("ธุรกรรมไม่สำเร็จบนเครือข่าย");
      }

      addActivity(type, amount, transaction.hash);
      showToast(
        (type === "deposit" ? "ฝาก" : "ถอน") + " " +
          Number(window.ethers.formatEther(amount)).toLocaleString("en-US", {
            maximumFractionDigits: 6,
          }) +
          " ETH สำเร็จ",
        "success",
      );
      await checkBalance();
    } catch (error) {
      showToast("ทำธุรกรรมไม่สำเร็จ: " + getErrorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  function openDialog(dialog) {
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      showToast("เบราว์เซอร์นี้ไม่รองรับหน้าต่างตั้งค่า กรุณาใช้เบราว์เซอร์รุ่นใหม่", "error");
    }
  }

  function loadStudentProfile() {
    const studentId = localStorage.getItem(STORAGE_KEYS.studentId) || "";
    const studentName = localStorage.getItem(STORAGE_KEYS.studentName) || "";
    elements.studentIdInput.value = studentId;
    elements.studentNameInput.value = studentName;
    elements.studentIdDisplay.textContent = studentId
      ? "รหัสนักศึกษา: " + studentId
      : "รหัสนักศึกษา: ยังไม่ได้ระบุ";
    elements.studentNameDisplay.textContent = studentName || "กรอกชื่อ-สกุลของนักศึกษา";
  }

  function bindEvents() {
    elements.connectButton.addEventListener("click", connectWallet);
    elements.checkBalanceButton.addEventListener("click", checkBalance);
    document.getElementById("edit-profile-button").addEventListener("click", function () {
      openDialog(elements.profileDialog);
    });
    document.getElementById("edit-contract-button").addEventListener("click", function () {
      elements.contractAddressInput.value = localStorage.getItem(STORAGE_KEYS.contract) || "";
      openDialog(elements.contractDialog);
    });

    elements.verifyInfuraBtn.addEventListener("click", verifyInfuraConnection);
    elements.lookupAddressBtn.addEventListener("click", lookupAddressBalance);
    elements.copyRpcButton.addEventListener("click", copyRpcUrl);

    elements.profileForm.addEventListener("submit", function (event) {
      event.preventDefault();
      localStorage.setItem(STORAGE_KEYS.studentId, elements.studentIdInput.value.trim());
      localStorage.setItem(STORAGE_KEYS.studentName, elements.studentNameInput.value.trim());
      loadStudentProfile();
      elements.profileDialog.close();
      showToast("บันทึกข้อมูลนักศึกษาแล้ว", "success");
    });

    elements.contractForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const address = elements.contractAddressInput.value.trim();
      if (!window.ethers || !window.ethers.isAddress(address)) {
        showToast("Contract address ไม่ถูกต้อง กรุณาตรวจสอบ address อีกครั้ง", "error");
        return;
      }

      localStorage.setItem(STORAGE_KEYS.contract, window.ethers.getAddress(address));
      bindContract();
      elements.contractDialog.close();
      elements.balanceValue.textContent = "—";
      elements.balanceUpdated.textContent = account
        ? "กำลังอ่านยอดเงินจาก Smart Contract"
        : "เชื่อมต่อกระเป๋าเพื่ออ่านยอดเงิน";
      showToast("บันทึก Contract address แล้ว", "success");
      if (account) {
        checkBalance();
      }
    });

    [elements.profileDialog, elements.contractDialog].forEach(function (dialog) {
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) {
          dialog.close();
        }
      });
      dialog.querySelector("[data-close-dialog]").addEventListener("click", function () {
        dialog.close();
      });
    });

    elements.depositForm.addEventListener("submit", function (event) {
      event.preventDefault();
      submitTransaction(
        "deposit",
        elements.depositForm.elements.amount.value,
      );
    });

    elements.withdrawForm.addEventListener("submit", function (event) {
      event.preventDefault();
      submitTransaction(
        "withdraw",
        elements.withdrawForm.elements.amount.value,
      );
    });

    if (window.ethereum) {
      window.ethereum.on("accountsChanged", function (accounts) {
        account = accounts[0] || null;
        if (!account) {
          provider = undefined;
          signer = undefined;
          contract = undefined;
          chainId = undefined;
        } else {
          provider = new window.ethers.BrowserProvider(window.ethereum);
          provider.getSigner().then(function (nextSigner) {
            signer = nextSigner;
            bindContract();
            if (contract) {
              checkBalance();
            }
          }).catch(function (error) {
            showToast("เปลี่ยนบัญชีไม่สำเร็จ: " + getErrorMessage(error), "error");
          });
        }
        updateWalletDisplay();
        elements.balanceValue.textContent = "—";
      });

      window.ethereum.on("chainChanged", function () {
        elements.balanceValue.textContent = "—";
        provider = new window.ethers.BrowserProvider(window.ethereum);
        refreshNetwork().then(function () {
          return account ? provider.getSigner() : undefined;
        }).then(function (nextSigner) {
          signer = nextSigner;
          bindContract();
          if (contract) {
            checkBalance();
          }
        }).catch(function (error) {
          showToast("เปลี่ยนเครือข่ายไม่สำเร็จ: " + getErrorMessage(error), "error");
        });
      });
    }
  }

  function initialize() {
    bindEvents();
    loadStudentProfile();
    bindContract();
    updateWalletDisplay();
  }

  initialize();
})();
