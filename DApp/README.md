# ChainBank DApp

เว็บ DApp สำหรับเชื่อมต่อ MetaMask และใช้งาน Smart Contract `Bank.sol` เพื่อฝาก ถอน และตรวจสอบยอด ETH ของ wallet ที่เชื่อมต่อ สร้างด้วย HTML, CSS และ JavaScript แบบ static จึงไม่ต้องติดตั้ง Node.js หรือ build ก่อนนำขึ้น GitHub Pages

## สิ่งที่ต้องมี

- MetaMask ใน browser
- อินเทอร์เน็ตสำหรับโหลด ethers.js และเชื่อมต่อ Ethereum
- ETH บนเครือข่ายที่เลือก (สำหรับทำแบบฝึกหัด แนะนำ Sepolia testnet และ ETH ทดสอบ)
- Contract address ที่ได้หลัง deploy `contracts/Bank.sol`

## 1. Deploy Smart Contract บน Sepolia

1. เปิด MetaMask แล้วเพิ่ม/เลือกเครือข่าย **Sepolia** และเตรียม Sepolia ETH จาก faucet ที่เชื่อถือได้
2. เปิด [Remix IDE](https://remix.ethereum.org/) แล้วสร้างไฟล์ `Bank.sol`
3. คัดลอกโค้ดจาก `contracts/Bank.sol` ไปวางใน Remix
4. ที่แท็บ **Solidity Compiler** เลือก compiler รุ่น `0.8.20` หรือใหม่กว่าในช่วง `0.8.x` แล้วกด **Compile Bank.sol**
5. ที่แท็บ **Deploy & Run Transactions** เลือก Environment เป็น **Injected Provider - MetaMask** ตรวจสอบว่า MetaMask ยังอยู่บน Sepolia และบัญชีถูกต้อง
6. เลือก contract `Bank` แล้วกด **Deploy** จากนั้นยืนยันธุรกรรมใน MetaMask
7. คัดลอก contract address ที่ Remix แสดงหลัง deploy สำเร็จ

> Contract นี้เก็บยอดแยกตาม address แต่ละบัญชี การฝากด้วยบัญชีหนึ่งจะไม่เพิ่มยอดของอีกบัญชีหนึ่ง และยอดในหน้าจอเป็นยอดภายใน contract ไม่ใช่ ETH ทั้งหมดใน wallet

## 2. เปิดเว็บและตั้งค่า

### ทดสอบในเครื่อง

เปิด `public/index.html` ใน browser ที่ติดตั้ง MetaMask หรือใช้ Live Server ใน VS Code หาก browser ปิดกั้นการทำงานของ MetaMask จาก `file://` ให้เปิดผ่าน local web server เช่น Live Server

### ใช้งานบน GitHub Pages

1. นำไฟล์ในโฟลเดอร์นี้ขึ้น GitHub repository และ push branch `main`
2. ที่ repository ไปที่ **Settings → Pages** แล้วเลือก **GitHub Actions** เป็น Build and deployment source
3. workflow `.github/workflows/deploy-pages.yml` จะเผยแพร่เนื้อหาใน `public/` เมื่อ push ไป `main` หรือ `master`
4. เปิด URL ที่ GitHub Pages แสดง (โดยทั่วไปคือ `https://<username>.github.io/<repository>/`)

### เริ่มใช้งาน DApp

1. กด **แก้ไขข้อมูลนักศึกษา** แล้วกรอกรหัสนักศึกษาและชื่อ-สกุล ข้อมูลนี้แสดงบนหน้าเว็บและเก็บใน browser เครื่องนั้น
2. กด **ตั้งค่าสัญญา** วาง contract address จาก Remix แล้วบันทึก
3. เลือกเครือข่ายเดียวกับตอน deploy contract ใน MetaMask แล้วกด **เชื่อมต่อ MetaMask**
4. ยืนยันการเชื่อมต่อใน MetaMask ยอดของบัญชีนั้นจะแสดงในการ์ดบัญชี
5. ฝาก: กรอกจำนวน ETH มากกว่า 0 แล้วกด **ฝากเงิน** และยืนยันธุรกรรม
6. ถอน: กรอกจำนวนไม่เกินยอดใน contract แล้วกด **ถอนเงิน** และยืนยันธุรกรรม
7. กด **ตรวจสอบยอด** เพื่ออ่าน `checkBlance()` จาก contract อีกครั้ง ธุรกรรมล่าสุดจากหน้านี้จะแสดงในรายการด้านล่าง

Contract address และข้อมูลนักศึกษาบันทึกด้วย `localStorage` ของ browser ไม่ได้ฝังไว้ใน source code และต้องตั้งค่าใหม่เมื่อเปลี่ยน browser/เครื่อง ค่าเหล่านี้ไม่เชื่อมโยงกับบัญชี GitHub Pages ของผู้ deploy

## ฟังก์ชัน Smart Contract

- `deposit()`: รับ ETH และเพิ่มยอดให้ address ที่ส่งธุรกรรม
- `withdraw(uint256 amount)`: ถอน ETH จากยอดของ caller โดยลดบัญชีก่อนโอน
- `checkBlance()`: อ่านยอดของ caller (คงการสะกด `Blance` ตามโจทย์)
- `Deposit` และ `Withdraw`: events สำหรับติดตามธุรกรรม

## ข้อควรทราบ

- ใช้ testnet สำหรับการเรียนและทดสอบ อย่านำ private key หรือ seed phrase ไปใส่ในเว็บไซต์
- ก่อนทำรายการ ตรวจสอบเครือข่ายและ contract address ให้ตรงกันเสมอ
- ธุรกรรมจริงต้องเสีย gas และเมื่อยืนยันแล้วไม่สามารถยกเลิกได้
- ethers.js โหลดจาก CDN ดังนั้นต้องเชื่อมต่ออินเทอร์เน็ตเพื่อใช้งานหน้า DApp
