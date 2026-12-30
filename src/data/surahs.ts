import type { JuzEntry, SurahMeta } from '../types/quran';

// Complete 114 Surahs metadata for instant offline browse & exact global ayah calculation.
export const SURAHS: SurahMeta[] = [
  { number: 1, nameLatin: 'Al-Fatihah', nameArabic: 'الفاتحة', meaningId: 'Pembukaan', ayahCount: 7, revelationType: 'Makkiyah' },
  { number: 2, nameLatin: 'Al-Baqarah', nameArabic: 'البقرة', meaningId: 'Sapi Betina', ayahCount: 286, revelationType: 'Madaniyah' },
  { number: 3, nameLatin: "Ali 'Imran", nameArabic: 'آل عمران', meaningId: 'Keluarga Imran', ayahCount: 200, revelationType: 'Madaniyah' },
  { number: 4, nameLatin: 'An-Nisa', nameArabic: 'النساء', meaningId: 'Wanita', ayahCount: 176, revelationType: 'Madaniyah' },
  { number: 5, nameLatin: "Al-Ma'idah", nameArabic: 'المائدة', meaningId: 'Hidangan', ayahCount: 120, revelationType: 'Madaniyah' },
  { number: 6, nameLatin: "Al-An'am", nameArabic: 'الأنعام', meaningId: 'Binatang Ternak', ayahCount: 165, revelationType: 'Makkiyah' },
  { number: 7, nameLatin: "Al-A'raf", nameArabic: 'الأعراف', meaningId: 'Tempat Tertinggi', ayahCount: 206, revelationType: 'Makkiyah' },
  { number: 8, nameLatin: 'Al-Anfal', nameArabic: 'الأنفال', meaningId: 'Harta Rampasan Perang', ayahCount: 75, revelationType: 'Madaniyah' },
  { number: 9, nameLatin: 'At-Taubah', nameArabic: 'التوبة', meaningId: 'Pengampunan', ayahCount: 129, revelationType: 'Madaniyah' },
  { number: 10, nameLatin: 'Yunus', nameArabic: 'يونس', meaningId: 'Yunus', ayahCount: 109, revelationType: 'Makkiyah' },
  { number: 11, nameLatin: 'Hud', nameArabic: 'هود', meaningId: 'Hud', ayahCount: 123, revelationType: 'Makkiyah' },
  { number: 12, nameLatin: 'Yusuf', nameArabic: 'يوسف', meaningId: 'Yusuf', ayahCount: 111, revelationType: 'Makkiyah' },
  { number: 13, nameLatin: "Ar-Ra'd", nameArabic: 'الرعد', meaningId: 'Guruh', ayahCount: 43, revelationType: 'Madaniyah' },
  { number: 14, nameLatin: 'Ibrahim', nameArabic: 'إبراهيم', meaningId: 'Ibrahim', ayahCount: 52, revelationType: 'Makkiyah' },
  { number: 15, nameLatin: 'Al-Hijr', nameArabic: 'الحجر', meaningId: 'Hijr', ayahCount: 99, revelationType: 'Makkiyah' },
  { number: 16, nameLatin: 'An-Nahl', nameArabic: 'النحل', meaningId: 'Lebah', ayahCount: 128, revelationType: 'Makkiyah' },
  { number: 17, nameLatin: "Al-Isra'", nameArabic: 'الإسراء', meaningId: 'Perjalanan Malam', ayahCount: 111, revelationType: 'Makkiyah' },
  { number: 18, nameLatin: 'Al-Kahf', nameArabic: 'الكهف', meaningId: 'Gua', ayahCount: 110, revelationType: 'Makkiyah' },
  { number: 19, nameLatin: 'Maryam', nameArabic: 'مريم', meaningId: 'Maryam', ayahCount: 98, revelationType: 'Makkiyah' },
  { number: 20, nameLatin: 'Taha', nameArabic: 'طه', meaningId: 'Taha', ayahCount: 135, revelationType: 'Makkiyah' },
  { number: 21, nameLatin: "Al-Anbiya'", nameArabic: 'الأنبياء', meaningId: 'Para Nabi', ayahCount: 112, revelationType: 'Makkiyah' },
  { number: 22, nameLatin: 'Al-Hajj', nameArabic: 'الحج', meaningId: 'Haji', ayahCount: 78, revelationType: 'Madaniyah' },
  { number: 23, nameLatin: "Al-Mu'minun", nameArabic: 'المؤمنون', meaningId: 'Orang-Orang Mukmin', ayahCount: 118, revelationType: 'Makkiyah' },
  { number: 24, nameLatin: 'An-Nur', nameArabic: 'النور', meaningId: 'Cahaya', ayahCount: 64, revelationType: 'Madaniyah' },
  { number: 25, nameLatin: 'Al-Furqan', nameArabic: 'الفرقان', meaningId: 'Pembeda', ayahCount: 77, revelationType: 'Makkiyah' },
  { number: 26, nameLatin: "Asy-Syu'ara'", nameArabic: 'الشعراء', meaningId: 'Para Penyair', ayahCount: 227, revelationType: 'Makkiyah' },
  { number: 27, nameLatin: 'An-Naml', nameArabic: 'النمل', meaningId: 'Semut', ayahCount: 93, revelationType: 'Makkiyah' },
  { number: 28, nameLatin: 'Al-Qasas', nameArabic: 'القصص', meaningId: 'Kisah-Kisah', ayahCount: 88, revelationType: 'Makkiyah' },
  { number: 29, nameLatin: "Al-'Ankabut", nameArabic: 'العنكبوت', meaningId: 'Laba-Laba', ayahCount: 69, revelationType: 'Makkiyah' },
  { number: 30, nameLatin: 'Ar-Rum', nameArabic: 'الروم', meaningId: 'Romawi', ayahCount: 60, revelationType: 'Makkiyah' },
  { number: 31, nameLatin: 'Luqman', nameArabic: 'لقمان', meaningId: 'Luqman', ayahCount: 34, revelationType: 'Makkiyah' },
  { number: 32, nameLatin: 'As-Sajdah', nameArabic: 'السجدة', meaningId: 'Sajdah', ayahCount: 30, revelationType: 'Makkiyah' },
  { number: 33, nameLatin: 'Al-Ahzab', nameArabic: 'الأحزاب', meaningId: 'Golongan Bersekutu', ayahCount: 73, revelationType: 'Madaniyah' },
  { number: 34, nameLatin: "Saba'", nameArabic: 'سبإ', meaningId: "Saba'", ayahCount: 54, revelationType: 'Makkiyah' },
  { number: 35, nameLatin: 'Fatir', nameArabic: 'فاطر', meaningId: 'Pencipta', ayahCount: 45, revelationType: 'Makkiyah' },
  { number: 36, nameLatin: 'Yasin', nameArabic: 'يس', meaningId: 'Yasin', ayahCount: 83, revelationType: 'Makkiyah' },
  { number: 37, nameLatin: 'As-Saffat', nameArabic: 'الصافات', meaningId: 'Barisan-Barisan', ayahCount: 182, revelationType: 'Makkiyah' },
  { number: 38, nameLatin: 'Sad', nameArabic: 'ص', meaningId: 'Sad', ayahCount: 88, revelationType: 'Makkiyah' },
  { number: 39, nameLatin: 'Az-Zumar', nameArabic: 'الزمر', meaningId: 'Rombongan', ayahCount: 75, revelationType: 'Makkiyah' },
  { number: 40, nameLatin: 'Ghafir', nameArabic: 'غافر', meaningId: 'Maha Pengampun', ayahCount: 85, revelationType: 'Makkiyah' },
  { number: 41, nameLatin: 'Fussilat', nameArabic: 'فصلت', meaningId: 'Yang Dijelaskan', ayahCount: 54, revelationType: 'Makkiyah' },
  { number: 42, nameLatin: 'Asy-Syura', nameArabic: 'الشورى', meaningId: 'Musyawarah', ayahCount: 53, revelationType: 'Makkiyah' },
  { number: 43, nameLatin: 'Az-Zukhruf', nameArabic: 'الزخرف', meaningId: 'Perhiasan', ayahCount: 89, revelationType: 'Makkiyah' },
  { number: 44, nameLatin: 'Ad-Dukhan', nameArabic: 'الدخان', meaningId: 'Kabut', ayahCount: 59, revelationType: 'Makkiyah' },
  { number: 45, nameLatin: 'Al-Jasiyah', nameArabic: 'الجاثية', meaningId: 'Yang Berlutut', ayahCount: 37, revelationType: 'Makkiyah' },
  { number: 46, nameLatin: 'Al-Ahqaf', nameArabic: 'الأحقاف', meaningId: 'Bukit Pasir', ayahCount: 35, revelationType: 'Makkiyah' },
  { number: 47, nameLatin: 'Muhammad', nameArabic: 'محمد', meaningId: 'Muhammad', ayahCount: 38, revelationType: 'Madaniyah' },
  { number: 48, nameLatin: 'Al-Fath', nameArabic: 'الفتح', meaningId: 'Kemenangan', ayahCount: 29, revelationType: 'Madaniyah' },
  { number: 49, nameLatin: 'Al-Hujurat', nameArabic: 'الحجرات', meaningId: 'Kamar-Kamar', ayahCount: 18, revelationType: 'Madaniyah' },
  { number: 50, nameLatin: 'Qaf', nameArabic: 'ق', meaningId: 'Qaf', ayahCount: 45, revelationType: 'Makkiyah' },
  { number: 51, nameLatin: 'Az-Zariyat', nameArabic: 'الذاريات', meaningId: 'Angin yang Menerbangkan', ayahCount: 60, revelationType: 'Makkiyah' },
  { number: 52, nameLatin: 'At-Tur', nameArabic: 'الطور', meaningId: 'Bukit Tur', ayahCount: 49, revelationType: 'Makkiyah' },
  { number: 53, nameLatin: 'An-Najm', nameArabic: 'النجم', meaningId: 'Bintang', ayahCount: 62, revelationType: 'Makkiyah' },
  { number: 54, nameLatin: 'Al-Qamar', nameArabic: 'القمر', meaningId: 'Bulan', ayahCount: 55, revelationType: 'Makkiyah' },
  { number: 55, nameLatin: 'Ar-Rahman', nameArabic: 'الرحمن', meaningId: 'Yang Maha Pemurah', ayahCount: 78, revelationType: 'Madaniyah' },
  { number: 56, nameLatin: "Al-Waqi'ah", nameArabic: 'الواقعة', meaningId: 'Hari Kiamat', ayahCount: 96, revelationType: 'Makkiyah' },
  { number: 57, nameLatin: 'Al-Hadid', nameArabic: 'الحديد', meaningId: 'Besi', ayahCount: 29, revelationType: 'Madaniyah' },
  { number: 58, nameLatin: 'Al-Mujadilah', nameArabic: 'المجادلة', meaningId: 'Gugatan', ayahCount: 22, revelationType: 'Madaniyah' },
  { number: 59, nameLatin: 'Al-Hasyr', nameArabic: 'الحشر', meaningId: 'Pengusiran', ayahCount: 24, revelationType: 'Madaniyah' },
  { number: 60, nameLatin: 'Al-Mumtahanah', nameArabic: 'الممتحنة', meaningId: 'Wanita yang Diuji', ayahCount: 13, revelationType: 'Madaniyah' },
  { number: 61, nameLatin: 'As-Saff', nameArabic: 'الصف', meaningId: 'Barisan', ayahCount: 14, revelationType: 'Madaniyah' },
  { number: 62, nameLatin: "Al-Jumu'ah", nameArabic: 'الجمعة', meaningId: 'Jumat', ayahCount: 11, revelationType: 'Madaniyah' },
  { number: 63, nameLatin: 'Al-Munafiqun', nameArabic: 'المنافقون', meaningId: 'Orang-Orang Munafik', ayahCount: 11, revelationType: 'Madaniyah' },
  { number: 64, nameLatin: 'At-Tagabun', nameArabic: 'التغابن', meaningId: 'Hari Dinampakkan Kesalahan', ayahCount: 18, revelationType: 'Madaniyah' },
  { number: 65, nameLatin: 'At-Talaq', nameArabic: 'الطلاق', meaningId: 'Talak', ayahCount: 12, revelationType: 'Madaniyah' },
  { number: 66, nameLatin: 'At-Tahrim', nameArabic: 'التحريم', meaningId: 'Mengharamkan', ayahCount: 12, revelationType: 'Madaniyah' },
  { number: 67, nameLatin: 'Al-Mulk', nameArabic: 'الملك', meaningId: 'Kerajaan', ayahCount: 30, revelationType: 'Makkiyah' },
  { number: 68, nameLatin: 'Al-Qalam', nameArabic: 'القلم', meaningId: 'Pena', ayahCount: 52, revelationType: 'Makkiyah' },
  { number: 69, nameLatin: 'Al-Haqqah', nameArabic: 'الحاقة', meaningId: 'Hari Kiamat', ayahCount: 52, revelationType: 'Makkiyah' },
  { number: 70, nameLatin: "Al-Ma'arij", nameArabic: 'المعارج', meaningId: 'Tempat Naik', ayahCount: 44, revelationType: 'Makkiyah' },
  { number: 71, nameLatin: 'Nuh', nameArabic: 'نوح', meaningId: 'Nuh', ayahCount: 28, revelationType: 'Makkiyah' },
  { number: 72, nameLatin: 'Al-Jinn', nameArabic: 'الجن', meaningId: 'Jin', ayahCount: 28, revelationType: 'Makkiyah' },
  { number: 73, nameLatin: 'Al-Muzzammil', nameArabic: 'المزمل', meaningId: 'Orang yang Berselimut', ayahCount: 20, revelationType: 'Makkiyah' },
  { number: 74, nameLatin: 'Al-Muddassir', nameArabic: 'المدثر', meaningId: 'Orang yang Berkemul', ayahCount: 56, revelationType: 'Makkiyah' },
  { number: 75, nameLatin: 'Al-Qiyamah', nameArabic: 'القيامة', meaningId: 'Hari Kiamat', ayahCount: 40, revelationType: 'Makkiyah' },
  { number: 76, nameLatin: 'Al-Insan', nameArabic: 'الإنسان', meaningId: 'Manusia', ayahCount: 31, revelationType: 'Madaniyah' },
  { number: 77, nameLatin: 'Al-Mursalat', nameArabic: 'المرسلات', meaningId: 'Malaikat yang Diutus', ayahCount: 50, revelationType: 'Makkiyah' },
  { number: 78, nameLatin: "An-Naba'", nameArabic: 'النبأ', meaningId: 'Berita Besar', ayahCount: 40, revelationType: 'Makkiyah' },
  { number: 79, nameLatin: "An-Nazi'at", nameArabic: 'النازعات', meaningId: 'Malaikat Pencabut', ayahCount: 46, revelationType: 'Makkiyah' },
  { number: 80, nameLatin: "'Abasa", nameArabic: 'عبس', meaningId: 'Ia Bermuka Masam', ayahCount: 42, revelationType: 'Makkiyah' },
  { number: 81, nameLatin: 'At-Takwir', nameArabic: 'التكوير', meaningId: 'Menggulung', ayahCount: 29, revelationType: 'Makkiyah' },
  { number: 82, nameLatin: 'Al-Infitar', nameArabic: 'الانفطار', meaningId: 'Terbelah', ayahCount: 19, revelationType: 'Makkiyah' },
  { number: 83, nameLatin: 'Al-Mutaffifin', nameArabic: 'المطففين', meaningId: 'Orang yang Curang', ayahCount: 36, revelationType: 'Makkiyah' },
  { number: 84, nameLatin: 'Al-Insyiqaq', nameArabic: 'الانشقاق', meaningId: 'Terbelah', ayahCount: 25, revelationType: 'Makkiyah' },
  { number: 85, nameLatin: 'Al-Buruj', nameArabic: 'البروج', meaningId: 'Gugusan Bintang', ayahCount: 22, revelationType: 'Makkiyah' },
  { number: 86, nameLatin: 'At-Tariq', nameArabic: 'الطارق', meaningId: 'Yang Datang di Malam Hari', ayahCount: 17, revelationType: 'Makkiyah' },
  { number: 87, nameLatin: "Al-A'la", nameArabic: 'الأعلى', meaningId: 'Yang Paling Tinggi', ayahCount: 19, revelationType: 'Makkiyah' },
  { number: 88, nameLatin: 'Al-Gasyiyah', nameArabic: 'الغاشية', meaningId: 'Hari Pembalasan', ayahCount: 26, revelationType: 'Makkiyah' },
  { number: 89, nameLatin: 'Al-Fajr', nameArabic: 'الفجر', meaningId: 'Fajar', ayahCount: 30, revelationType: 'Makkiyah' },
  { number: 90, nameLatin: 'Al-Balad', nameArabic: 'البلد', meaningId: 'Negeri', ayahCount: 20, revelationType: 'Makkiyah' },
  { number: 91, nameLatin: 'Asy-Syams', nameArabic: 'الشمس', meaningId: 'Matahari', ayahCount: 15, revelationType: 'Makkiyah' },
  { number: 92, nameLatin: 'Al-Lail', nameArabic: 'الليل', meaningId: 'Malam', ayahCount: 21, revelationType: 'Makkiyah' },
  { number: 93, nameLatin: 'Ad-Duha', nameArabic: 'الضحى', meaningId: 'Waktu Duha', ayahCount: 11, revelationType: 'Makkiyah' },
  { number: 94, nameLatin: 'Al-Insyirah', nameArabic: 'الشرح', meaningId: 'Kelapangan', ayahCount: 8, revelationType: 'Makkiyah' },
  { number: 95, nameLatin: 'At-Tin', nameArabic: 'التين', meaningId: 'Buah Tin', ayahCount: 8, revelationType: 'Makkiyah' },
  { number: 96, nameLatin: "Al-'Alaq", nameArabic: 'العلق', meaningId: 'Segumpal Darah', ayahCount: 19, revelationType: 'Makkiyah' },
  { number: 97, nameLatin: 'Al-Qadr', nameArabic: 'القدر', meaningId: 'Kemuliaan', ayahCount: 5, revelationType: 'Makkiyah' },
  { number: 98, nameLatin: 'Al-Bayyinah', nameArabic: 'البينة', meaningId: 'Bukti yang Nyata', ayahCount: 8, revelationType: 'Madaniyah' },
  { number: 99, nameLatin: 'Az-Zalzalah', nameArabic: 'الزلزلة', meaningId: 'Kegoncangan', ayahCount: 8, revelationType: 'Madaniyah' },
  { number: 100, nameLatin: "Al-'Adiyat", nameArabic: 'العاديات', meaningId: 'Kuda Perang', ayahCount: 11, revelationType: 'Makkiyah' },
  { number: 101, nameLatin: "Al-Qari'ah", nameArabic: 'القارعة', meaningId: 'Hari Kiamat', ayahCount: 11, revelationType: 'Makkiyah' },
  { number: 102, nameLatin: 'At-Takasur', nameArabic: 'التكاثر', meaningId: 'Bermegah-Megahan', ayahCount: 8, revelationType: 'Makkiyah' },
  { number: 103, nameLatin: "Al-'Asr", nameArabic: 'العصر', meaningId: 'Masa', ayahCount: 3, revelationType: 'Makkiyah' },
  { number: 104, nameLatin: 'Al-Humazah', nameArabic: 'الهمزة', meaningId: 'Pengumpat', ayahCount: 9, revelationType: 'Makkiyah' },
  { number: 105, nameLatin: 'Al-Fil', nameArabic: 'الفيل', meaningId: 'Gajah', ayahCount: 5, revelationType: 'Makkiyah' },
  { number: 106, nameLatin: 'Quraisy', nameArabic: 'قريش', meaningId: 'Suku Quraisy', ayahCount: 4, revelationType: 'Makkiyah' },
  { number: 107, nameLatin: "Al-Ma'un", nameArabic: 'الماعون', meaningId: 'Barang Berguna', ayahCount: 7, revelationType: 'Makkiyah' },
  { number: 108, nameLatin: 'Al-Kausar', nameArabic: 'الكوثر', meaningId: 'Nikmat Berlimpah', ayahCount: 3, revelationType: 'Makkiyah' },
  { number: 109, nameLatin: 'Al-Kafirun', nameArabic: 'الكافرون', meaningId: 'Orang-Orang Kafir', ayahCount: 6, revelationType: 'Makkiyah' },
  { number: 110, nameLatin: 'An-Nasr', nameArabic: 'النصر', meaningId: 'Pertolongan', ayahCount: 3, revelationType: 'Madaniyah' },
  { number: 111, nameLatin: 'Al-Lahab', nameArabic: 'اللهب', meaningId: 'Gejolak Api', ayahCount: 5, revelationType: 'Makkiyah' },
  { number: 112, nameLatin: 'Al-Ikhlas', nameArabic: 'الإخلاص', meaningId: 'Ikhlas', ayahCount: 4, revelationType: 'Makkiyah' },
  { number: 113, nameLatin: 'Al-Falaq', nameArabic: 'الفلق', meaningId: 'Waktu Subuh', ayahCount: 5, revelationType: 'Makkiyah' },
  { number: 114, nameLatin: 'An-Nas', nameArabic: 'الناس', meaningId: 'Manusia', ayahCount: 6, revelationType: 'Makkiyah' },
];

export const JUZ_LIST: JuzEntry[] = [
  { juz: 1, surahNumber: 1, ayahNumber: 1, label: 'Al-Fatihah 1' },
  { juz: 2, surahNumber: 2, ayahNumber: 142, label: 'Al-Baqarah 142' },
  { juz: 3, surahNumber: 2, ayahNumber: 253, label: 'Al-Baqarah 253' },
  { juz: 4, surahNumber: 3, ayahNumber: 93, label: "Ali 'Imran 93" },
  { juz: 5, surahNumber: 4, ayahNumber: 24, label: 'An-Nisa 24' },
  { juz: 6, surahNumber: 4, ayahNumber: 148, label: 'An-Nisa 148' },
  { juz: 7, surahNumber: 5, ayahNumber: 82, label: "Al-Ma'idah 82" },
  { juz: 8, surahNumber: 6, ayahNumber: 111, label: "Al-An'am 111" },
  { juz: 9, surahNumber: 7, ayahNumber: 88, label: "Al-A'raf 88" },
  { juz: 10, surahNumber: 8, ayahNumber: 41, label: 'Al-Anfal 41' },
  { juz: 11, surahNumber: 9, ayahNumber: 93, label: 'At-Taubah 93' },
  { juz: 12, surahNumber: 11, ayahNumber: 6, label: 'Hud 6' },
  { juz: 13, surahNumber: 12, ayahNumber: 53, label: 'Yusuf 53' },
  { juz: 14, surahNumber: 15, ayahNumber: 1, label: 'Al-Hijr 1' },
  { juz: 15, surahNumber: 17, ayahNumber: 1, label: "Al-Isra' 1" },
  { juz: 16, surahNumber: 18, ayahNumber: 75, label: 'Al-Kahf 75' },
  { juz: 17, surahNumber: 21, ayahNumber: 1, label: "Al-Anbiya' 1" },
  { juz: 18, surahNumber: 23, ayahNumber: 1, label: "Al-Mu'minun 1" },
  { juz: 19, surahNumber: 25, ayahNumber: 21, label: 'Al-Furqan 21' },
  { juz: 20, surahNumber: 27, ayahNumber: 56, label: 'An-Naml 56' },
  { juz: 21, surahNumber: 29, ayahNumber: 46, label: "Al-'Ankabut 46" },
  { juz: 22, surahNumber: 33, ayahNumber: 31, label: 'Al-Ahzab 31' },
  { juz: 23, surahNumber: 36, ayahNumber: 28, label: 'Yasin 28' },
  { juz: 24, surahNumber: 39, ayahNumber: 32, label: 'Az-Zumar 32' },
  { juz: 25, surahNumber: 41, ayahNumber: 47, label: 'Fussilat 47' },
  { juz: 26, surahNumber: 46, ayahNumber: 1, label: 'Al-Ahqaf 1' },
  { juz: 27, surahNumber: 51, ayahNumber: 31, label: 'Az-Zariyat 31' },
  { juz: 28, surahNumber: 58, ayahNumber: 1, label: 'Al-Mujadilah 1' },
  { juz: 29, surahNumber: 67, ayahNumber: 1, label: 'Al-Mulk 1' },
  { juz: 30, surahNumber: 78, ayahNumber: 1, label: "An-Naba' 1" },
];

export function getSurahMeta(surahNumber: number): SurahMeta {
  return SURAHS.find((s) => s.number === surahNumber) ?? SURAHS[0];
}

// Cumulative ayah count before each surah for mathematically exact global ayah numbers (1..6236).
const SURAH_OFFSETS: number[] = (() => {
  const offsets: number[] = [0];
  let sum = 0;
  for (const s of SURAHS) {
    offsets.push(sum);
    sum += s.ayahCount;
  }
  return offsets;
})();

export function getGlobalAyahNumber(surahNumber: number, ayahNumber: number): number {
  const offset = SURAH_OFFSETS[surahNumber] ?? 0;
  return offset + ayahNumber;
}

const SURAH_ALIASES: Record<number, string[]> = {
  17: ['bani israil', 'isra'],
  18: ['al-kahfi', 'kahfi'],
  40: ["al-mu'min", 'al-mumin', 'mumin'],
  58: ['al-mujadalah', 'mujadalah'],
  94: ['asy-syarh', 'as-syarh', 'syarh', 'alam nasyrah', 'insyirah'],
  111: ['al-masad', 'masad', 'lahab'],
};

export function matchesSurahQuery(surah: SurahMeta, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  if (String(surah.number) === q) return true;
  if (surah.nameLatin.toLowerCase().includes(q)) return true;
  if (surah.meaningId.toLowerCase().includes(q)) return true;
  if (surah.nameArabic.includes(rawQuery.trim())) return true;
  const normalizedQ = q.replace(/[^a-z0-9]/g, '');
  if (surah.nameLatin.toLowerCase().replace(/[^a-z0-9]/g, '').includes(normalizedQ)) {
    return true;
  }
  const aliases = SURAH_ALIASES[surah.number] ?? [];
  return aliases.some(
    (alias) => alias.includes(q) || alias.replace(/[^a-z0-9]/g, '').includes(normalizedQ)
  );
}

