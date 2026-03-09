-- ==============================================
-- Seed Data — 12 İlan + 1 Admin Kullanıcı
-- create_tables.sql çalıştırıldıktan SONRA çalıştırın
-- ==============================================

USE EmlakDB;
GO

-- Önce tabloları temizle (tekrar çalıştırmak için)
DELETE FROM Listings;
DELETE FROM Messages;
DELETE FROM Users;
DBCC CHECKIDENT ('Listings', RESEED, 0);
DBCC CHECKIDENT ('Messages', RESEED, 0);
DBCC CHECKIDENT ('Users', RESEED, 0);
GO

-- ==============================================
-- ADMIN KULLANICI
-- Email: admin@emlak.com  Şifre: admin123
-- bcrypt hash (admin123, 10 rounds)
-- ==============================================
INSERT INTO Users (Name, Email, PasswordHash, Role)
VALUES (
  N'Ahmet Yılmaz',
  'admin@emlak.com',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',  -- admin123
  'admin'
);
GO

-- ==============================================
-- İLANLAR
-- ==============================================
INSERT INTO Listings (Title, Description, Price, PriceNote, [Type], Category, City, District, M2, Rooms, Floor, Bathrooms, BuildingAge, Features, Images, Status, IsFeatured)
VALUES
-- 1
(
  N'Merkezi Konumda Lüks 3+1 Daire',
  N'Elazığ Merkez''de yer alan bu lüks daire, şehrin kalbinde konumlanmış olup tüm sosyal olanaklar çevresindedir. Yüksek kaliteli iç yapım malzemeleri kullanılmış olan daire, ferah ve aydınlık bir yaşam alanı sunmaktadır.',
  3850000, '', N'Satılık', N'Daire', N'Elazığ', N'Merkez', 145, N'3+1', N'5. Kat', N'2', N'3 Yıl',
  N'Doğalgaz/Kombi,Asansör,Otopark,Balkon,Depolu,Güvenlik Kamerası,Isıcam,Çelik Kapı,Amerikan Mutfak,Yüksek Tavan',
  N'images/listing-daire.png',
  N'active', 0
),
-- 2
(
  N'Deniz Manzaralı Özel Havuzlu Villa',
  N'Bodrum Yalıkavak''ta muhteşem deniz manzarası ve özel havuzuyla nefes kesen bu villa, lüks yaşamın tüm ayrıntılarını bir arada sunmaktadır.',
  28500000, '', N'Satılık', N'Villa', N'Bodrum', N'Yalıkavak', 380, N'5+1', N'Müstakil', N'4', N'5 Yıl',
  N'Özel Havuz,Deniz Manzarası,Peyzaj Bahçe,Kapalı Garaj,Akıllı Ev Sistemi,Klima,Güvenlik,Jeneratör,Açık Teras,BBQ Alanı',
  N'images/listing-villa.png',
  N'active', 1
),
-- 3
(
  N'Boğaz Manzaralı Premium Ofis Katı',
  N'İstanbul Levent''te A+ ofis binasında yer alan bu prestijli ofis katı, Boğaz manzarasıyla çalışma deneyimini bambaşka bir boyuta taşımaktadır.',
  185000, N'/ay', N'Kiralık', N'Ofis', N'İstanbul', N'Levent', 520, N'Açık Plan', N'18. Kat', N'3 WC', N'2 Yıl',
  N'Boğaz Manzarası,Fiber İnternet,Merkezi Klima,Kapalı Otopark,7/24 Güvenlik,Resepsiyon,Toplantı Odaları,Jeneratör,Kafeterya,A Enerji',
  N'images/listing-ofis.png',
  N'active', 0
),
-- 4
(
  N'Yeni Yapı Sıfır 2+1 Daire',
  N'Elazığ Uçbağlar''da yeni yapı sıfır daire olup hiç kullanılmamıştır. Modern mimari tasarımı ve kullanılan kaliteli malzemeleriyle konforlu bir yaşam sunmaktadır.',
  2100000, '', N'Satılık', N'Daire', N'Elazığ', N'Uçbağlar', 95, N'2+1', N'3. Kat', N'1', N'Sıfır',
  N'Sıfır Daire,Doğalgaz,Asansör,Güvenlikli Site,Balkon,Isıcam,Çelik Kapı,Amerikan Mutfak,Depo,Kapalı Otopark',
  N'images/listing-yeni-daire.png',
  N'active', 0
),
-- 5
(
  N'Eşyalı Ferah 3+1 Kiralık Daire',
  N'Malatya Merkez''de tam eşyalı, ferah ve aydınlık 3+1 daire. Geniş mutfak, büyük oturma odası ve güzel şehir manzarasıyla konforlu bir kiralık yaşam alanı.',
  22000, N'/ay', N'Kiralık', N'Daire', N'Malatya', N'Merkez', 130, N'3+1', N'7. Kat', N'2', N'7 Yıl',
  N'Tam Eşyalı,Doğalgaz,Asansör,Şehir Manzarası,Balkon,Beyaz Eşya,Uydu,İnternet,Güvenlik,Otopark',
  N'images/listing-kiralik-3oda.png',
  N'active', 0
),
-- 6
(
  N'İmarlı Konut Arsası – Yatırımlık',
  N'Elazığ Kovancılar''da imar planına dahil edilmiş, tapulu ve müstakil parsel. KAKS: 1.50 ve TAKS: 0.30 ile konut projesi için son derece uygun bir arsa.',
  4200000, '', N'Satılık', N'Arsa', N'Elazığ', N'Kovancılar', 1200, N'—', N'—', N'—', N'—',
  N'İmarlı,Tapulu,Müstakil Parsel,Köşe Parsel,Altyapı Hazır,Karayoluna Yakın,KAKS: 1.50,TAKS: 0.30,Konut İmarlı,Yatırımlık',
  N'images/listing-arsa.png',
  N'active', 0
),
-- 7
(
  N'Kadıköy 3+1 Daire',
  N'Kadıköy''de merkezi konumdaki bu daire, ulaşım kolaylığı ve sosyal olanakları ile öne çıkmaktadır.',
  4200000, '', N'Satılık', N'Daire', N'İstanbul', N'Kadıköy', 130, N'3+1', N'4. Kat', N'2', N'8 Yıl',
  N'Metro Yakını,Doğalgaz,Asansör,Balkon,Güvenlik,Isıcam',
  N'images/listing-daire.png',
  N'active', 0
),
-- 8
(
  N'Beşiktaş Kiralık Ofis',
  N'Beşiktaş''ta prestijli bir lokasyonda yer alan modern ofis, her türlü işletme için uygundur.',
  45000, N'/ay', N'Kiralık', N'Ofis', N'İstanbul', N'Beşiktaş', 150, N'Açık Plan', N'6. Kat', N'2 WC', N'5 Yıl',
  N'Merkezi Konum,Fiber İnternet,Klima,Güvenlik,Otopark',
  N'images/listing-ofis.png',
  N'active', 0
),
-- 9
(
  N'Şişli Satılık Dükkan',
  N'Şişli''nin işlek caddesinde yer alan bu dükkan, yoğun yaya trafiği avantajıyla ticari faaliyetler için idealdir.',
  8750000, '', N'Satılık', N'Dükkan', N'İstanbul', N'Şişli', 120, N'—', N'Zemin', N'1 WC', N'10 Yıl',
  N'İşlek Cadde,Çift Vitrin,Yüksek Tavan,Depo,Su Elektrik Hazır',
  N'images/listing-ofis.png',
  N'pending', 0
),
-- 10
(
  N'Sarıyer Villa Satılık',
  N'Sarıyer''de huzurlu bir mahallede geniş bahçeli müstakil villa. Doğayla iç içe, şehirden kaçmak isteyenler için ideal.',
  22500000, '', N'Satılık', N'Villa', N'İstanbul', N'Sarıyer', 320, N'5+1', N'Müstakil', N'3', N'12 Yıl',
  N'Geniş Bahçe,Doğa Manzarası,Kapalı Garaj,Havuz,Güvenlik,Klima',
  N'images/listing-villa.png',
  N'active', 0
),
-- 11
(
  N'Ataşehir 2+1 Kiralık Daire',
  N'Ataşehir''de ulaşımı kolay, merkezi konumlu 2+1 kiralık daire. Hazır eşya opsiyonu mevcuttur.',
  28000, N'/ay', N'Kiralık', N'Daire', N'İstanbul', N'Ataşehir', 90, N'2+1', N'8. Kat', N'1', N'4 Yıl',
  N'Metro Yakını,Doğalgaz,Asansör,Balkon,Güvenlikli Site',
  N'images/listing-daire.png',
  N'active', 0
),
-- 12
(
  N'Maltepe Satılık Arsa',
  N'Maltepe''de imar durumu müsait, köşe konumlu yatırımlık arsa. Bölgenin hızla gelişmesiyle değer kazanması beklenmektedir.',
  12000000, '', N'Satılık', N'Arsa', N'İstanbul', N'Maltepe', 850, N'—', N'—', N'—', N'—',
  N'Köşe Parsel,İmarlı,Tapulu,Altyapı Hazır,Değerli Konum',
  N'images/listing-arsa.png',
  N'passive', 0
);
GO

-- Örnek mesajlar
INSERT INTO Messages (Name, Phone, Email, Subject, [Message], IsRead)
VALUES
(N'Mehmet Kaya', '0532 111 22 33', 'mehmet@test.com', N'Kadıköy 3+1 Daire Hakkında', N'Merhaba, ilanınızı inceledim ve ilgileniyorum. Fiyat konusunda pazarlık payı var mı?', 0),
(N'Ayşe Demir', '0533 222 33 44', 'ayse@test.com', N'Beşiktaş Ofis Kiralama', N'Ofis için randevu almak istiyorum. Bu hafta içinde uygun bir gün var mı?', 0),
(N'Hasan Çelik', '0534 333 44 55', NULL, N'Sarıyer Villa Fiyat Teklifi', N'Sarıyer''deki villanız için 20.000.000 TL teklif vermek istiyorum.', 0),
(N'Fatma Arslan', '0535 444 55 66', 'fatma@test.com', N'Ataşehir Kiralık Daire', N'Dairenin daha fazla fotoğrafını görebilir miyim?', 1);
GO

PRINT N'✅ Seed data yüklendi! 12 ilan, 4 mesaj ve 1 admin kullanıcı oluşturuldu.';
PRINT N'Admin giriş: admin@emlak.com / admin123';
GO
