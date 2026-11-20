# Live classroom · v3.2.0

For a teacher and students sitting together with phones, tablets or laptops.
Students may work individually or in pairs on one device. No student accounts.

## Start the classroom

1. Install Python 3.9 or newer on the teacher’s computer. This server uses only
   Python’s standard library; no package install or database setup is needed.
2. Extract the ZIP. Open a terminal in its extracted folder and run:

   ```sh
   python3 classroom_server.py --host 0.0.0.0 --port 8080
   ```

   On Windows, `py -3 classroom_server.py --host 0.0.0.0 --port 8080` also works.
3. Keep the terminal open. Copy the **teacher creation key** shown there. This
   private key lets you create rooms; share only the room code with students.
4. Open `http://localhost:8080/classroom.html` on the teacher’s computer.
   Expand **Teacher controls**, enter the key, and choose **Create a room**.
5. Find the computer’s IPv4 address in the Wi-Fi network settings, for example
   `192.168.1.10`. Enter `http://192.168.1.10:8080` under **Computer’s classroom
   Wi-Fi address**. Choose **Use this address for students**.
6. Share the resulting student link and the six-character room code. Students
   connect to the same classroom Wi-Fi, open that link, and choose **Join**.
   A localhost link does not work on a student’s phone.
7. Verify one phone can join before class. The computer must stay awake and its
   firewall/network must allow devices to reach TCP port 8080. Some school
   guest networks isolate devices; ask the school IT team for an allowed
   classroom network if phones cannot reach the server.

## Lead the lesson (about 30 minutes)

- Discuss the opening question before introducing the terms.
- Start the first prediction; allow individual thought and conversation.
- Watch response counts. Choose **Close answers & reveal** when ready.
- Discuss binding and response using the receptor strip and response bar.
- Adjust the shared demonstration after reveal. Phones update about every
  1.5 seconds while visible. There is no countdown or speed-based scoring.
- Advance through full agonist, partial agonist, antagonist alone, competition,
  more agonist, and a final explanation in students’ own words.
- End the session. Download the class summary if needed, then delete the room.

Both teacher and student can choose English / ไทย independently. Student text
is kept exactly as written. Teacher explanations are collapsed by default;
review unmoderated student text before projecting it. Students see their own
feedback and class totals after reveal, never another student’s written answer.
There are no scores or rankings.

## Data and reconnection

A device receives an anonymous learner number and a private token. The token
is kept in sessionStorage: reloading the same tab resumes the session. Closing
the tab or clearing storage may lose that identity; rejoining creates another
number. Keep the teacher tab open. A teacher session resumes after server
restart while its room remains valid and the tab still holds the token.

Rooms expire 12 hours after creation. Expired rooms become inaccessible
immediately; the running server deletes them at its next cleanup (up to one
minute), or on the next write if restarted later. The downloaded JSON summary
is a separate copy controlled by the teacher. The server records learner
numbers and answers, without names or IP addresses. It suppresses access logs;
a separately configured host/proxy may have its own logs.

The built-in server is for a trusted classroom LAN. For internet hosting, use
an HTTPS reverse proxy and persistent private storage; keep the server behind
that proxy rather than exposing the development listener directly.

## Hosting and existing site

GitHub Pages can serve the independent explorer and the classroom entry page,
but it cannot run the live API. To use live rooms, open the pages served by the
included Python server. The entry link in the explorer opens separately and
leaves the existing simulation in its original tab.

PHP analytics from v3.1.5 remains in the package for PHP hosting. This Python
classroom server does not execute PHP; its explorer page may show that the
optional counter is unavailable. Classroom participation is separate from that
counter and adds no IP logging.

## เริ่มใช้งานแบบสั้น (ภาษาไทย)

1. แตกไฟล์บนคอมพิวเตอร์ครูที่มี Python 3.9 ขึ้นไป เปิดเทอร์มินัลในโฟลเดอร์นั้น
2. รัน `python3 classroom_server.py --host 0.0.0.0 --port 8080`
3. เปิด `http://localhost:8080/classroom.html` ใช้กุญแจครูที่แสดงในเทอร์มินัลสร้างห้อง
4. ดูที่อยู่ IPv4 ของ Wi-Fi คอมพิวเตอร์ เช่น `192.168.1.10` ใส่
   `http://192.168.1.10:8080` ในช่องที่อยู่ Wi-Fi สำหรับนักเรียน
5. ให้นักเรียนต่อ Wi-Fi เดียวกัน เปิดลิงก์นักเรียนแล้วเข้าร่วมด้วยรหัสห้อง
   อย่าส่งกุญแจครูให้นักเรียน และอย่าใช้ลิงก์ localhost บนโทรศัพท์
6. ชวนคุย ให้คาดการณ์ แล้วครูกดแสดงผลเพื่ออธิบายก่อนข้อถัดไป
7. ทดสอบด้วยโทรศัพท์หนึ่งเครื่องก่อนสอน จบแล้วดาวน์โหลดสรุปและลบห้องได้

ตัวเลขเป็นหน่วยสมมติเพื่อเรียนรู้ ไม่ใช่คำแนะนำขนาดยา ไม่มีคะแนนหรืออันดับ
