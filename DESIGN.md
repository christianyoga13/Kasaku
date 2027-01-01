---
name: "Kasaku"
description: "Sistem desain mobile-first yang bersih, tegas, dan cepat dipindai untuk aplikasi pencatat pengeluaran pribadi berbasis email bank dan input cepat."
---

## Overview

Kasaku dirancang untuk pengguna mobile (PWA iOS/Android) yang ingin memantau arus kas harian dan sisa budget bulanan tanpa rasa rumit. Bahasa visualnya mengusung gaya **Editorial Slate & Cobalt** dengan kepribadian tenang, akurat, dan terstruktur: latar belakang abu-abu sejuk yang bersih, biru kobalt tegas untuk aksi utama dan saldo, serta aksen merah tua untuk penanda pengeluaran atau peringatan ambang budget.

## Colors

Palet warna menggunakan sistem peran semantik berbasis tonalitas agar kontras teks selalu memenuhi standar WCAG AA. Warna status (`success`, `warning`, `error`) digunakan khusus untuk menandai pemasukan, peringatan budget 80%, dan batas terlewati—bukan untuk dekorasi.

- **Primary (`#0037B0` / `#1D4ED8`):** Menandai aksi utama seperti tombol "Catat", tab aktif, dan indikator utama.
- **Secondary (`#BA0035` / `#E21E49`):** Aksen merah tua untuk menandai pengeluaran menonjol atau peringatan cepat.
- **Surface (`#F8F9FB` → `#FFFFFF`):** Lapisan tonal sejuk yang memisahkan kartu informasi tanpa bergantung pada bayangan tebal.

```yaml
colors:
  light:
    primary: "#0037B0"
    on-primary: "#FFFFFF"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#BA0035"
    on-secondary: "#FFFFFF"
    secondary-container: "#E21E49"
    on-secondary-container: "#FFFBFF"
    tertiary: "#7F2500"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    success: "#15803D"
    on-success: "#FFFFFF"
    success-container: "#DCFCE7"
    on-success-container: "#14532D"
    warning: "#B45309"
    on-warning: "#FFFFFF"
    warning-container: "#FEF3C7"
    on-warning-container: "#78350F"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F8F9FB"
    on-background: "#191C1E"
    surface: "#F8F9FB"
    surface-dim: "#D9DADC"
    surface-bright: "#F8F9FB"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F4F6"
    surface-container: "#EDEEF0"
    surface-container-high: "#E7E8EA"
    surface-container-highest: "#E1E2E4"
    on-surface: "#191C1E"
    surface-variant: "#E0E1F4"
    on-surface-variant: "#434655"
    outline: "#747686"
    outline-variant: "#C4C5D7"
    inverse-surface: "#2E3132"
    inverse-on-surface: "#F0F1F3"
    inverse-primary: "#B7C4FF"
  dark:
    primary: "#B7C4FF"
    on-primary: "#002682"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#FFB3B6"
    on-secondary: "#68001A"
    secondary-container: "#CC003C"
    on-secondary-container: "#FFDCDC"
    tertiary: "#FFB59C"
    on-tertiary: "#5C1900"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    success: "#86EFAC"
    on-success: "#052E16"
    success-container: "#14532D"
    on-success-container: "#DCFCE7"
    warning: "#FCD34D"
    on-warning: "#451A03"
    warning-container: "#78350F"
    on-warning-container: "#FEF3C7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#111415"
    on-background: "#E1E2E4"
    surface: "#111415"
    surface-dim: "#111415"
    surface-bright: "#37393B"
    surface-container-lowest: "#0C0F10"
    surface-container-low: "#191C1E"
    surface-container: "#1D2022"
    surface-container-high: "#282A2C"
    surface-container-highest: "#323537"
    on-surface: "#E1E2E4"
    surface-variant: "#434655"
    on-surface-variant: "#C4C5D7"
    outline: "#8E90A0"
    outline-variant: "#434655"
    inverse-surface: "#E1E2E4"
    inverse-on-surface: "#2E3132"
    inverse-primary: "#2151DA"
```

## Typography

Tipografi menggunakan **Plus Jakarta Sans** untuk judul dan nominal saldo agar terlihat tegas namun ramah, **Be Vietnam Pro** untuk label daftar transaksi dan isi teks yang padat agar mudah dibaca di layar HP, serta **Source Code Pro** untuk timestamp, ID email sumber, dan metadata teknis. Semua angka mata uang dan persentase wajib menggunakan `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Be Vietnam Pro"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Be Vietnam Pro"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Be Vietnam Pro"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Be Vietnam Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Tata letak mengikuti **Fluid Grid** satu kolom untuk viewport mobile (`390px`), dengan margin halaman `16px` dan ritme jarak kelipatan `4px`. Daftar transaksi menggunakan kepadatan **Compact Ledger** (`12px` padding vertikal per baris) agar 5–6 transaksi terbaru langsung terlihat tanpa perlu banyak guliran.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Hierarki visual dibangun melalui **Tonal Layers** (perbedaan tingkat warna permukaan dari `surface` ke `surface-container-lowest` untuk kartu utama) dan garis tepi kontras rendah (`outline-variant` `1px`). Hindari bayangan berat atau efek blur berlebihan; gunakan hanya bayangan ambient sangat halus pada tombol aksi utama di bilah navigasi bawah.

## Shapes

Bahasa bentuk **Soft Tactile**: sudut melengkung yang lembut namun terstruktur. Kartu utama memakai `16px`, item daftar atau sub-kartu memakai `12px`, kontrol kecil memakai `8px`, dan chip filter serta tombol aksi utama berbentuk pill (`9999px`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Gerakan terasa cepat dan akurat tanpa animasi dekoratif yang berputar terus-menerus. Perubahan status tombol dan chip selesai dalam `100ms`, sementara panel atau sheet muncul dalam `220ms` dengan perlambatan halus.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Nada suara:** Ringkas, langsung, dan membantu—seperti catatan keuangan pribadi yang rapi (contoh: *"Sisa batas hari ini Rp85.000"*, bukan *"Selamat! Anda telah menghemat..."*).
- **Kapitalisasi:** Gunakan *sentence case* untuk judul bagian, label tombol, dan status; gunakan *title case* hanya untuk nama merchant dan kategori.
- **Terminologi:** Konsisten menggunakan *"Catat"* untuk input manual cepat, *"Perlu dicek"* untuk transaksi email yang butuh koreksi, *"Batas harian"* untuk limit pengeluaran per hari, dan *"Transfer"* untuk pemindahan antar rekening sendiri agar tidak dihitung sebagai pengeluaran.
- **Format angka & waktu:** Nominal selalu dalam Rupiah bilangan bulat tanpa desimal dengan pemisah titik (`Rp250.000`, `-Rp48.500`, `+Rp500.000`). Waktu menggunakan format 24 jam ringkas (`14:20`, `Hari ini`, `Kemarin`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
