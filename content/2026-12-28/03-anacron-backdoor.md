---
title: Google พบ backdoor ใน anacron ของ Debian ซ่อนอยู่หนึ่งปี และติดไปกับ Ubuntu 26.10 Desktop
date: 2026-12-24
category: tech
tags: [Security, Linux, Supply Chain]
sources:
  - Tenable | https://www.tenable.com/blog/cve-2026-159651-frequently-asked-questions-about-the-anacron-supply-chain-backdoor
---
ทีมความปลอดภัยของ Google ตรวจแพ็กเกจของ Debian แล้วพบ backdoor ใน anacron ตัวรันงานตามเวลาของ Linux ช่องโหว่ได้รหัส CVE-2026-159651 คะแนน CVSS 7.0 กระทบเวอร์ชัน 2.3-46 ถึง 2.3-53

เครื่องที่ใช้ Debian 12, Debian 13, Ubuntu 24.04 LTS และ 26.04 LTS ไม่ได้รับผลกระทบ เครื่องที่ต้องรีบดูคือ Ubuntu 26.10 Desktop และ Debian testing

<!--more-->

**มันทำงานอย่างไร:** โค้ดจะรันไฟล์ขนาด 4 KB ด้วยสิทธิ์ root เฉพาะเมื่อค่า SHA-256 ของไฟล์ตรงกับค่าที่ฝังไว้ และซ่อนร่องรอยออกจาก log ผู้โจมตีจึงต้องวางไฟล์นั้นในเครื่องให้ได้ก่อน ยังไม่มีรายละเอียดว่าโจมตีตรงจากระยะไกลได้

**มันเข้ามาได้อย่างไร:** พ.ย. 2568 มีผู้ร่วมพัฒนาเสนอฟีเจอร์ตรวจว่าสคริปต์ถูกแก้หรือไม่โดยเทียบ hash แล้วโค้ดชุดนั้นเองที่พา backdoor เข้ามา Debian ปล่อยออกไปในเดือนถัดมา

**เช็กเครื่องตัวเอง**

- รัน apt-cache policy anacron แล้วดูบรรทัด Installed
- Ubuntu 26.10 ต้องเป็น 2.3-50ubuntu1.1 ขึ้นไป
- Debian testing และ Kali ต้องเป็น 2.3-53.1 ขึ้นไป

การอัปเดตจะลบ backdoor ออก แต่ไม่ได้บอกว่าก่อนหน้านี้เคยถูกใช้หรือยัง
