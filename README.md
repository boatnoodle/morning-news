# ข่าวเช้า

เว็บ: https://boatnoodle.github.io/morning-news/

เว็บสรุปข่าวรายวันภาษาไทย ออกแบบสำหรับมือถือก่อน ข่าวทุกเรื่องเป็นไฟล์ Markdown ใน repo นี้ ไม่ต้องติดตั้งแพ็กเกจ ใช้แค่ Node 18 ขึ้นไป

    content/YYYY-MM-DD/_day.md        สรุปของวัน ตัวเลขตลาด เรื่องที่ต้องตาม
    content/YYYY-MM-DD/01-slug.md     ข่าวหนึ่งเรื่องต่อหนึ่งไฟล์ เลขนำหน้าคือลำดับ
    site/index.html                   ต้นฉบับหน้าเว็บ สีหลักอยู่บนสุดของ <style>
    scripts/build.mjs                 ตรวจไฟล์ แล้วสร้าง docs/
    scripts/cleanup.mjs               ลบฉบับที่เก่ากว่า 31 วัน
    docs/                             เว็บที่สร้างแล้ว GitHub Pages อ่านจากตรงนี้ ห้ามแก้มือ

## คำสั่ง

    node scripts/build.mjs              สร้างเว็บ ถ้าไฟล์ผิดจะหยุดและบอกว่าผิดตรงไหน
    node scripts/cleanup.mjs            ดูก่อนว่าจะลบอะไร ยังไม่ลบ
    node scripts/cleanup.mjs --apply    ลบจริง

เนื้อหาเรียบเรียงโดย AI จากแหล่งข่าวที่ลิงก์ไว้ในแต่ละเรื่อง ขั้นตอนอัปเดตอยู่ใน [UPDATE.md](UPDATE.md)
