# Roboarm Studio — 3D Robot Kol & Blok Kodlama Simülatörü

Staj projesi olan **Roboarm** temel alınarak geliştirilmiş, mobil ve masaüstü uyumlu interaktif 3D robot kol blok kodlama web uygulaması.

## Özellikler
- **Gerçek Google Blockly (`zelos`) Arayüzü:** `Başlangıçta`, `Motor sürücü başlat`, `Sürücü Servo (1–4)`, `ms bekle`, `Say` döngüsü ve döngü değişkeni blokları.
- **3D Robot Kol Simülasyonu (Three.js):** 4 eksenli (Taban, Omuz, Dirsek, Tutucu) yumuşak animasyonlu robot kol ve açı kılavuzu.
- **2 Aşamalı Görev Sistemi:**
  - **Görev 1 (Temel):** Küpü `A (45°)` noktasından alıp `B (135°)` hedefine yerleştirme.
  - **Görev 2 (Meydan Okuma):** Ortadaki bariyere çarpmadan `Küp 1 (35°)` ve `Küp 2 (65°)` nesnelerini kendi hedeflerine (`115°` / `145°`) ayıklama.
- **Canlı MicroPython Önizleme**, **1x / 2x Hız**, **Tam Ekran Sunum Modu** ve **QR ile Paylaşım**.

## Yerelde Çalıştırma
```bash
npm install
npm run dev -- --host
```

## Vercel ile Yayınlama (Deploy)
1. Bu klasörü GitHub'da yeni bir repo olarak yükle.
2. [vercel.com](https://vercel.com) üzerinden **Add New Project** → GitHub reponu seç.
3. Framework Preset otomatik **Vite** olarak algılanır; **Deploy** butonuna bas.
4. Oluşan `*.vercel.app` linkini açtığında sağ üstteki **QR** butonu canlı adresi otomatik QR koda dönüştürür.
