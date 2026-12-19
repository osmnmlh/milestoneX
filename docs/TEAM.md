# Team & ownership (4 people, web only, MVP)

| Kişi (GitHub) | Rol | Sahip olduğu yerler | Issue'lar |
|---|---|---|---|
| **Osman — @osmnmlh** | Kararlar, spec dondurma | `docs/DECISIONS.md` | #1 C1 · #16 Karar panosu |
| **Emirhan — @Skylowerr** | Arayüz tasarımı, frontend ve demo videosu | `apps/web/`, video | #5 F1 · #6 F2 · #7 F3 · #14 Video |
| **Sudenur — @sudeeOz** | Gas ölçümü, paralel havuz ölçümü | `scripts/`, `docs/measurements/` | #12 B1 · #13 B2 |
| **Göktuğ Ferdi Uylaş** (@GoktugFerdi) | Kontratlar, deploy, demo verisi, README | `contracts/`, `README.md` | #2 C2 · #3 C3 · #4 C4 · #15 B4 |

## Zaman çizelgesi (8 saat)
| Saat | Hedef |
|---|---|
| 0–1 | Kararlar (#1, #16), ilk testnet deploy (#3), web iskeleti çalışır (#5) |
| 1–4 | Proje sayfası (#6), sertleştirme (#2), ölçüm script'leri (#12/#13) |
| 4–5:30 | Uçtan uca testnet akışı UI'dan çalışır; demo kampanyaları hazır (#4) |
| 5:30–7 | Video çekimi + kurgu (#14) |
| 7–8 | README & teslim (#15), son kontrol |

## Kurallar
- Kendi klasörün dışındaki dosyalara dokunacaksan önce sahibine yaz.
- ABI değişikliği yalnızca kontrat sahibinden çıkar; `export-abi.sh` sonrası frontend'e haber.
- Kararları (docs/DECISIONS.md) agent değil ekip verir — agent sorar, siz cevaplarsınız.
