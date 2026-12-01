SAVDO SYSTEM — bir nechta sklad va klientlar bilan

Ishga tushirish:
1. ZIPni oching va papkani VS Code'da oching.
2. Terminal -> New Terminal.
3. npm install
4. npm run dev
5. Terminalda ko‘rsatilgan localhost manzilini brauzerda oching.

Asosiy imkoniyatlar:
- SKLAD: istalgancha sklad qo‘shish, nom va manzil/izoh yozish.
- KLIENTLAR: klient nomi, telefon va izohini saqlash.
- TOVARLAR: kategoriya, kod, nom, birlik va narx bilan tovar kiritish.
- ZAKUP: skladni tanlab xarid/kirim kiritish; qoldiq oshadi.
- PRODAJA: sklad va klientni tanlab sotuv kiritish; qoldiq kamayadi.
- OMBOR QOLDIG‘I: har bir sklad bo‘yicha kirim, chiqim va qoldiqni ko‘rish.
- TARIX: operatsiyalar sanasi, sklad, tovar, klient, miqdor va summasi.
- Tarixdan ZAKUP yoki PRODAJA operatsiyasini bekor qilish mumkin.
- Sotuvda tanlangan skladda yetarli qoldiq bo‘lmasa, tizim sotuvni saqlamaydi.
- Ma'lumotlar brauzer localStorage xotirasida saqlanadi.

Muhim:
Bu hozircha bitta qurilma/brauzerda ishlaydigan lokal dastur. Bir nechta telefon yoki kompyuterdan birgalikda foydalanish, ma'lumotlarni internet orqali sinxronlash uchun server va umumiy ma'lumotlar bazasini ulash kerak. Klientlar bo‘yicha hozircha savdo tarixi va jami savdo summasi ko‘rsatiladi; qarzdorlik/kassa moduli alohida qo‘shilishi mumkin.
