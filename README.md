# ข่าวเช้า

เว็บ: https://boatnoodle.github.io/morning-news/

เว็บสรุปข่าวรายวันภาษาไทย ออกแบบสำหรับมือถือก่อน ข่าวทุกเรื่องเป็นไฟล์ Markdown ใน repo นี้ ไม่ต้องติดตั้งแพ็กเกจ ใช้แค่ Node 18 ขึ้นไป

    content/YYYY-MM-DD/_day.md        สรุปของวัน ตัวเลขตลาด เรื่องที่ต้องตาม
    content/YYYY-MM-DD/01-slug.md     ข่าวหนึ่งเรื่องต่อหนึ่งไฟล์ เลขนำหน้าคือลำดับ
    site/index.html                   ต้นฉบับหน้าเว็บ สีหลักอยู่บนสุดของ <style>
    scripts/build.mjs                 ตรวจไฟล์ แล้วสร้าง docs/
    scripts/cleanup.mjs               ลบฉบับที่เก่ากว่า 31 วัน
    scripts/feedback.mjs              อ่านปุ่มชอบ/ไม่ชอบจาก issue แล้วสรุปลง feedback/
    scripts/youtube.mjs               หาคลิปใหม่และสรุป รันใน GitHub Actions ก่อนรอบเช้า
    sources/youtube-channels.json     ช่อง YouTube ที่ติดตาม
    feedback/                         ผลโหวตและสรุปความสนใจ สคริปต์เขียนเอง ห้ามแก้มือ
    docs/                             เว็บที่สร้างแล้ว GitHub Pages อ่านจากตรงนี้ ห้ามแก้มือ

## คำสั่ง

    node scripts/build.mjs              สร้างเว็บ ถ้าไฟล์ผิดจะหยุดและบอกว่าผิดตรงไหน
    node scripts/cleanup.mjs            ดูก่อนว่าจะลบอะไร ยังไม่ลบ
    node scripts/cleanup.mjs --apply    ลบจริง

## คลิปจาก YouTube

`.github/workflows/youtube.yml` รอบข่าวเช้าเป็นคนสั่งรัน และมีตารางเวลาสำรอง 03:17 ถึง 06:17 น. ทุกชั่วโมง หาคลิปใหม่ด้วย YouTube Data API ให้ Gemini API สรุป แล้ววางผลใน branch `youtube-inbox` ซึ่งเก็บเฉพาะชุดล่าสุด ย้อนหลัง 72 ชั่วโมง ถ้าส่วนนี้ล้ม ข่าวเช้ายังออกตามปกติ

ต้องมี secret สองตัวใน Settings > Secrets and variables > Actions คือ `YOUTUBE_API_KEY` และ `GEMINI_API_KEY` ถ้ายังไม่มี workflow จะจบโดยไม่ทำอะไร

เพิ่มช่อง: ใส่อีกบรรทัดใน `sources/youtube-channels.json` ด้วย channel id ที่ขึ้นต้นด้วย UC, `speaker` คือชื่อคนพูดที่ใช้ในข่าว แต่ละรอบสรุปสลับช่องทีละคลิป ช่องละไม่เกิน `max_new_per_run` และรวมกันไม่เกิน 4 ชั่วโมง เพราะ Gemini แบบฟรีรับวิดีโอได้วันละ 8 ชั่วโมง
ทดสอบด้วยข้อมูลสมมติ: `node --test scripts/youtube.test.mjs`

## ปุ่มชอบและไม่ชอบ

หน้าเว็บเก็บที่กดไว้ในเครื่องของผู้อ่าน เมื่อกดส่งจะเปิดหน้าสร้าง issue ที่กรอกไว้ให้แล้ว ไม่มี token ในหน้าเว็บ ตัวอัปเดตรายวันรับเฉพาะ issue จากบัญชีเจ้าของ repo และอ่านเฉพาะบล็อก news-feedback-v1

เนื้อหาเรียบเรียงโดย AI จากแหล่งข่าวที่ลิงก์ไว้ในแต่ละเรื่อง ขั้นตอนอัปเดตอยู่ใน [UPDATE.md](UPDATE.md)
