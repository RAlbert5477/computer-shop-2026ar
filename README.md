# computer-shop-2026ar

Projekt zaliczeniowy z przedmiotu **Programowanie BackEnd** (Politechnika Krakowska) —
Lab 06 ("Podstawy architektury i routingu w Next.js") + Lab 07 ("Trasy dynamiczne
i filtry w Next.js") + Lab 08 ("PostgreSQL i Prisma w aplikacji sklepu") + Lab 09
("Uwierzytelnianie i własny koszyk"), wraz ze wszystkimi rozszerzeniami opcjonalnymi
Lab 06/07, **wszystkimi czterema rozszerzeniami Lab 08** (model koszyka, historia
zamówień, indeksy i zapytania, zapis współbieżny) oraz **jednym rozszerzeniem
Lab 09 — "Historia użytkownika"**. Część podstawowa Lab 08 zastępuje plik JSON
bazą PostgreSQL obsługiwaną przez Prisma ORM; część podstawowa Lab 09 dodaje
logowanie przez GitHub OAuth (Better Auth) i w pełni serwerowo kontrolowany,
własny koszyk każdego użytkownika.

## Wersje

- Next.js 16.3.8 (App Router)
- React 19.2
- TypeScript (strict)
- Node.js 24 LTS (patrz `.nvmrc`) — wymagane do uruchomienia
- Tailwind CSS 4
- Vitest 5
- **Prisma 7 + PostgreSQL 17** (Lab 08) — dokładne wersje `prisma`, `@prisma/client`
  i `@prisma/adapter-pg` ustalane są przy pierwszej instalacji (patrz niżej) i mają
  być identyczne w trójce pakietów.
- **Better Auth 1.7.7 + `@better-auth/prisma-adapter` 1.7.14** (Lab 09), pakiet CLI
  `auth` przypięty na 1.7.7 — wersje narzucone przez specyfikację laboratorium,
  wpisane już w `package.json` (`npm install` je pobierze).

## Uruchomienie (lokalnie, poza tym środowiskiem)

Repozytorium **nie zawiera** katalogu `node_modules`, `package-lock.json` ani
wygenerowanego klienta Prisma (`lib/generated/`) — trzeba je przygotować
samodzielnie. **To środowisko (sandbox, w którym napisano ten kod) nie ma
działającego demona Dockera ani dostępu do rejestru npm, więc nic z poniższego
nie mogło zostać tu faktycznie uruchomione/zweryfikowane end-to-end — kod
przygotowano wg specyfikacji laboratorium i logiki z Lab 06/07, ale wymaga
sprawdzenia na Twoim komputerze.**

```bash
npm install
npm run generate:products   # generuje data/products.json (100 produktów) — do Lab 06/07
```

Pozostałe skrypty ogólne:

```bash
npm run lint      # ESLint
npm run test      # Vitest (testy jednostkowe + integracyjne, jeśli DATABASE_URL_TEST ustawione)
npm run build      # build produkcyjny
npm run start      # uruchomienie builda produkcyjnego
```

`data/products.json` jest też dołączone w repozytorium (wygenerowane tym samym
skryptem, deterministycznie — ten sam seed zawsze da ten sam wynik), więc
`npm run generate:products` jest potrzebne tylko, jeśli chcesz wygenerować dane
od nowa.

## Lab 08 — PostgreSQL i Prisma

### 1. Instalacja Prisma (ustalenie dokładnej wersji)

Projekt celowo **nie** ma wpisanych na sztywno wersji `prisma`/`@prisma/client`/
`@prisma/adapter-pg` w `package.json` — zgodnie z treścią laboratorium, to Ty
ustalasz i zapisujesz dokładną poprawkę Prisma 7 przy pierwszej instalacji:

```bash
npm install --save-dev --save-exact prisma@7 tsx @types/pg
npm install --save-exact @prisma/client@7 @prisma/adapter-pg@7 pg dotenv
npm ls prisma @prisma/client @prisma/adapter-pg   # sprawdź, że wszystkie trzy mają tę samą wersję
```

Po tym kroku `package.json`/`package-lock.json` będą miały zapisaną dokładną,
rozwiązaną wersję — kolejne osoby pracujące nad projektem używają już `npm ci`.

### 2. Lokalna baza w Dockerze

```bash
npm run db:up      # docker compose up -d --wait (obraz postgres:17)
npm run db:ps
npm run db:logs
```

Skopiuj `.env.example` do `.env` i w razie potrzeby dostosuj `DATABASE_URL`
(domyślnie pasuje do `compose.yaml`). **Nie** używaj `docker compose down -v`
do zwykłego restartu — usuwa wolumen i dane. Do zatrzymania/wznowienia:
`npm run db:stop` / `npm run db:start`.

### 3. Migracja i generowanie klienta

Migracja `prisma/migrations/20261201120000_catalog/migration.sql` jest już
przygotowana (schemat `Category`/`Product` + ręcznie dopisane `CHECK` na
`id`/`price`/`amount` i `COLLATE "C"` na `nameSortKey` — Prisma 7 nie deklaruje
`CHECK` bezpośrednio w `schema.prisma`). **Zalecenie:** zanim zaufasz tej
migracji, zweryfikuj ją samodzielnie poleceniem z Listingu 6.1 laboratorium —
jeśli Twoja wersja Prisma wygenerowałaby inny SQL dla `schema.prisma`, podmień
plik `migration.sql` na wynik `prisma migrate dev --create-only --name catalog`
i dopisz do niego cztery instrukcje `ALTER TABLE` z końca obecnego pliku.

```bash
npx --no-install prisma validate
npx --no-install prisma migrate dev     # zastosuje przygotowaną migrację do lokalnej bazy
npx --no-install prisma generate        # generuje lib/generated/prisma (ignorowane przez git)
```

### 4. Seed (powtarzalny import danych z Lab 06)

```bash
npx --no-install prisma db seed
# lub: npm run db:seed
```

`prisma/seed.ts` waliduje `data/products.json` tą samą walidacją co Lab 06
(`lib/products/validate.ts`), zapisuje 4 kategorie i 100 produktów przez
`upsert` w jednej transakcji, licząc `nameSortKey` wspólną funkcją
(`computeNameSortKey` w `lib/products/sortKey.ts`). Dwukrotne uruchomienie
daje ten sam katalog bez duplikatów — zweryfikuj przez
`npx --no-install prisma studio` albo proste zapytanie liczące rekordy przed
i po drugim uruchomieniu.

### 5. Aplikacja z bazą

```bash
npm run dev
```

Repozytorium aplikacji (`lib/products/repository.ts`) jest teraz
`PrismaProductRepository` — buduje `where`/`orderBy` z parametrów URL
(`lib/products/searchParams.ts`), bez odczytu całej tabeli do pamięci.
Strony katalogu, szczegółów, obrazka (pełnej i modalnej) oraz
`generateMetadata` wywołują `await connection()` z `next/server`, żeby
wymusić odczyt aktualnych danych przy każdym żądaniu — `generateStaticParams`
z rozszerzenia Lab 07 (statyczne ID 1/17/34) został **usunięty**, bo
blokowałby to zachowanie. Moduł połączenia (`lib/db.ts`) jest chroniony przez
`server-only` i współdzieli jedną instancję `PrismaClient` w procesie (cache
w `globalThis`, odporny na przeładowania modułów w dev).

### 6. Kontrolowana zmiana stanu magazynowego (weryfikacja trwałości)

```bash
npm run set-amount -- 1 7
```

`scripts/set-product-amount.ts` tworzy własnego klienta Prisma (nie importuje
`lib/db.ts`, bo ten jest `server-only`), weryfikuje ID, wymaga dokładnie
jednego zmienionego rekordu i **celowo nie blokuje** wartości ujemnych po
stronie skryptu — ujemny `amount` ma zostać odrzucony przez ograniczenie
`CHECK` w bazie (`npm run set-amount -- 1 -5` powinno zakończyć się błędem
z Postgresa, nie cichym zapisem). Żeby sprawdzić trwałość: zmień stan,
zrestartuj `npm run dev` **i** kontener (`npm run db:stop && npm run db:start`),
odczytaj katalog/szczegóły ponownie bez ponownego seeda.

### 7. Testy integracyjne

`lib/products/__tests__/repository.integration.test.ts` wymaga **osobnej**
bazy testowej pod `DATABASE_URL_TEST` (patrz `.env.example`) i jest pomijany
automatycznie, gdy ta zmienna nie jest ustawiona:

```bash
DATABASE_URL=$DATABASE_URL_TEST npx --no-install prisma migrate deploy
npm run test
```

Test ma zabezpieczenie: odmawia działania, jeśli `DATABASE_URL_TEST` jest
identyczne z `DATABASE_URL` albo nie zawiera w sobie słowa „test” — żeby nie
dało się przez pomyłkę uruchomić czyszczenia danych na bazie deweloperskiej.

### Ograniczenia Lab 08 w tej dostawie

Z racji braku działającego Dockera/rejestru npm w środowisku, w którym
przygotowano ten kod, **żadna** z poniższych komend (`migrate dev`,
`db seed`, `npm run dev` z realną bazą, testy integracyjne, skrypty
rozszerzeń) nie została tu faktycznie wykonana — tylko logikę niezależną od
bazy (walidacja, `computeNameSortKey`, generator danych) udało się
zweryfikować lokalnie. **Musisz przejść poniższe kroki u siebie i wpisać
realne wyniki w sekcje "Wynik" niżej** — to też wymaganie samego
laboratorium (rozdz. 8).

## Rozszerzenia Lab 08 (rozdział 10)

Zrealizowano wszystkie cztery rozszerzenia. Kolejność uruchamiania (każde
zakłada, że część podstawowa jest już zasiana — `npm run db:seed`):

### 1. Model koszyka

Modele `User` (pola zgodne z Better Auth: `id`, `name`, unikalny `email`,
`emailVerified`, opcjonalne `image`, `createdAt`/`updatedAt` — bez hasła,
bez logowania), `Cart` (`userId` unikalne) i `CartItem` (para
`cartId`+`productId` unikalna, `CHECK (quantity BETWEEN 1 AND 99)` w migracji
`20261201121500_cart_and_orders`).

```bash
npm run db:seed:ext   # fikcyjny użytkownik jan.kowalski@example.com + koszyk z 2 pozycjami
```

**Wynik (wpisz po uruchomieniu u siebie):** _______________________________

### 2. Historia zamówień

Modele `Order` (unikalny `number`, status jako enum `OrderStatus`) i
`OrderItem` — **snapshot** z chwili zakupu (`productName`, `productCode`,
`unitPrice`, `lineTotal`), relacja do `Product` z `onDelete: SetNull`
(usunięcie produktu z katalogu NIE usuwa historii zamówień — `productId`
staje się `null`, snapshot zostaje). `CHECK` na dodatnią ilość, nieujemną
cenę jednostkową i spójność `lineTotal = quantity * unitPrice`.

```bash
npm run db:seed:ext              # (jeśli jeszcze nie uruchomione) — tworzy 4 deterministyczne zamówienia
npm run demo:order-snapshot      # zmienia cenę produktu 1, pokazuje że suma zamówienia ORD-2026-0001 się nie zmienia, przywraca cenę
```

**Wynik (wklej konsolę po uruchomieniu u siebie):**

```
_______________________________
```

### 3. Indeksy i zapytania (EXPLAIN)

Zapytanie katalogu (kategoria + dostępność + sortowanie) początkowo korzysta
z prostego indeksu na `categoryId` (migracja bazowa). Migracja
`20261201122000_catalog_index` zamienia go na indeks złożony
`(categoryId, amount)`.

```bash
npm run bench:seed                 # wstawia 50 000 wierszy testowych (id >= 5 000 000)

# "PRZED": cofnij się do stanu bez indeksu złożonego, np. zastosuj migracje
# tylko do 20261201121500_cart_and_orders (migrate deploy do tego punktu) albo
# ręcznie: DROP INDEX "Product_categoryId_amount_idx";
#          CREATE INDEX "Product_categoryId_idx" ON "Product"("categoryId");
npm run explain:catalog

# "PO": zastosuj migrację z indeksem złożonym (npm run migrate / migrate:deploy
# do końca historii migracji) i uruchom ponownie:
npm run explain:catalog

npm run bench:seed -- --clean      # sprzątanie po benchmarku
```

**Wynik — PRZED (wklej plan zapytania):**

```
_______________________________
```

**Wynik — PO (wklej plan zapytania):**

```
_______________________________
```

**Uzasadnienie kosztu zapisu/miejsca na indeks:** indeks złożony
`(categoryId, amount)` zajmuje dodatkowe miejsce na dysku i nieznacznie
spowalnia każdy `INSERT`/`UPDATE` kolumny `amount` (trzeba przebudować wpis
indeksu), ale przyspiesza najczęstsze zapytanie katalogu (filtr kategoria +
dostępność) z sekwencyjnego skanu całej tabeli do skanu indeksu. Przy 100
rekordach z Lab 06/07 planer Postgresa i tak prawdopodobnie wybierze
sekwencyjny odczyt (tańszy niż doskok do indeksu przy tak małej tabeli) —
różnica staje się widoczna dopiero na większym zestawie (`bench-seed.ts`).
_(Dopisz tu, co faktycznie pokazał `EXPLAIN` u Ciebie.)_

### 4. Zapis współbieżny

`lib/products/reserveStock.ts` — atomowa rezerwacja: `UPDATE ... SET amount
= amount - quantity WHERE id = ? AND amount >= quantity`, warunek i zapis
w JEDNEJ instrukcji SQL (nie: osobny odczyt + bezwarunkowy zapis). Wystarcza
domyślny poziom izolacji `READ COMMITTED` — nie jest potrzebna transakcja
`SERIALIZABLE` ani ręczne ponawianie, bo Postgres sam serializuje dwa
współbieżne `UPDATE`-y na tym samym wierszu.

```bash
npm run demo:concurrency
```

Skrypt tworzy fikcyjny produkt testowy z 1 sztuką na stanie, odpala **dwie
równoczesne** próby rezerwacji tej sztuki (`Promise.all`) i sprawdza, że
dokładnie jedna się udała, po czym sprząta fixture.

**Wynik (wklej konsolę po uruchomieniu u siebie):**

```
_______________________________
```

## Lab 09 — Uwierzytelnianie i własny koszyk

Część podstawowa: logowanie przez **GitHub OAuth** (Better Auth), sesje
trzymane w PostgreSQL (nie w podpisanym, samodzielnym cookie), i **własny
koszyk każdego użytkownika** — wszystkie operacje na koszyku ustalają
właściciela WYŁĄCZNIE z sesji odczytanej po stronie serwera, nigdy z danych
przysłanych przez klienta. Plus jedno rozszerzenie: **Historia użytkownika**.

### Konfiguracja GitHub OAuth App

1. GitHub → Settings → Developer settings → **OAuth Apps** → New OAuth App
   (NIE "GitHub App" — to inny typ rejestracji).
2. Homepage URL: `http://localhost:3000`
3. Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
4. Wygeneruj Client Secret, uzupełnij `.env` (skopiowane z `.env.example`):

```bash
BETTER_AUTH_SECRET="…"   # openssl rand -base64 32
BETTER_AUTH_URL="http://localhost:3000"
GITHUB_CLIENT_ID="…"
GITHUB_CLIENT_SECRET="…"
```

Żadna z tych zmiennych nie ma prefiksu `NEXT_PUBLIC_` — wszystkie są czytane
wyłącznie po stronie serwera (`lib/auth.ts`, `requireEnv()` w
`lib/auth-env.ts` rzuca czytelny błąd zamiast cicho maskować brak przez
rzutowanie typu).

### Instalacja i migracja

```bash
npm install   # dociąga better-auth, @better-auth/prisma-adapter, auth (CLI) — już w package.json
npx --no-install prisma generate
npx --no-install prisma migrate deploy   # albo: npm run migrate (dev)
```

**WAŻNE — zweryfikuj schemat Better Auth u siebie.** W tym środowisku nie ma
działającego demona Dockera ani dostępu do rejestru npm, więc nie dało się
tu uruchomić generatora CLI Better Auth. Modele `Session`/`Account`/
`Verification` w `prisma/schema.prisma` (oraz migracja
`prisma/migrations/20261209120000_better_auth/`) zostały napisane ręcznie
wg udokumentowanego, domyślnego schematu adaptera Prisma Better Auth
1.7.x — **koniecznie porównaj je z tym, co faktycznie wygeneruje CLI**:

```bash
npx --no-install auth generate --config ./auth.ts --adapter prisma --output auth.prisma
```

Porównaj wygenerowany `auth.prisma` z sekcją "Modele Better Auth" w
`prisma/schema.prisma`. Jeśli się różnią (np. inna domyślna wartość ID,
dodatkowe pole), dostosuj ręczną migrację PRZED jej zastosowaniem na
realnej bazie — nie edytuj już zastosowanej migracji; dopisz nową.
`auth.ts` (katalog główny, tylko dla CLI) celowo nie importuje `lib/db.ts`
(ma `"server-only"`, co nie ma zastosowania poza żądaniem Next.js) — tworzy
własnego, jednorazowego klienta Prisma wyłącznie do odczytu konfiguracji
przez generator.

### Kontrakt operacji na koszyku

| Operacja | Właściciel ustalany z | Atomowość |
|---|---|---|
| `getMyCart()` | `session.user.id` | odczyt, brak zapisu |
| `addProduct(productId)` | `session.user.id` | `SELECT ... FOR UPDATE` + transakcja — dwa równoległe wywołania dla tego samego produktu/użytkownika serializują się (patrz `lib/cart/service.ts`, `addProductForUser`) |
| `setQuantity(itemId, quantity)` | `session.user.id` | kontrola właściciela i zapis w JEDNYM zapytaniu (`updateMany({ where: { id, cart: { userId } } })`) |
| `removeItem(itemId)` | `session.user.id` | j.w., `deleteMany` |

Dokładne miejsce, w którym serwer ustala właściciela: `lib/auth/session.ts`
(`getCurrentSession()`, czyta `headers()` bieżącego żądania) oraz każda
funkcja w `lib/cart/actions.ts` — zawsze `const session = await
getCurrentSession(); … session.user.id`, nigdy identyfikator z argumentów
funkcji przysłanych przez klienta. Reguły ilości: liczba całkowita 1..99
(`lib/cart/validate.ts`) i nie większa niż aktualny `Product.amount` —
sprawdzane i w serwisie, i (dla ilości) przez `CHECK` w bazie
(`cart_item_quantity_range`, już z Lab 08).

### Ręczna weryfikacja izolacji właściciela (dwa konta, dwie przeglądarki)

Sam test repozytorium z jawnie podanym `userId` (patrz
`lib/cart/__tests__/service.integration.test.ts`) **nie dowodzi**, skąd
serwer naprawdę wziął tożsamość — to wymaga prawdziwego żądania HTTP z
prawdziwą/sfałszowaną sesją, czego nie da się odtworzyć w tym środowisku
bez uruchomionego serwera Next.js. Zweryfikuj to u siebie:

1. `npm run build && npm run start`.
2. W dwóch różnych przeglądarkach (albo w oknie prywatnym) zaloguj się
   dwoma różnymi kontami GitHub (Konto A i Konto B).
3. Jako Konto A dodaj produkt do koszyka, zanotuj `itemId` (Prisma Studio,
   tabela `CartItem`).
4. Spróbuj zmienić/usunąć TĘ pozycję jako Konto B (np. przez konsolę
   przeglądarki: `fetch` do strony `/basket` i wywołanie akcji — albo po
   prostu: Konto B nie zobaczy tej pozycji na `/basket`, bo
   `getCartForUser` filtruje po `userId`).
5. Wyloguj się (lub poczekaj na wygaśnięcie sesji) i sprawdź, że próba
   jakiejkolwiek mutacji koszyka bez zalogowania zwraca błąd
   "Musisz się zalogować" (a nie 500 ani ciche powodzenie).

**Wynik (wklej, co zaobserwowałeś/aś u siebie):**

```
_______________________________
```

### Rozszerzenie: Historia użytkownika

`/order-history` pokazuje WYŁĄCZNIE zamówienia zalogowanego użytkownika
(`lib/orders/repository.ts`, `getOrdersForUser(prisma, userId)`), reużywając
modeli `Order`/`OrderItem` z rozszerzenia Lab 08 "Historia zamówień" (snapshot
nazwy/kodu/ceny z chwili zakupu, `onDelete: SetNull` dla usuniętego produktu).
`/order-history/[id]` pokazuje szczegóły jednego zamówienia —
`getOrderForUser(prisma, userId, orderId)` zwraca `null` RÓWNIEŻ, gdy
zamówienie istnieje, ale należy do kogoś innego (ten sam wynik `404` co dla
ID, które w ogóle nie istnieje — brak wycieku informacji przez różnicę w
odpowiedzi).

Zgodnie z wymaganiem laboratorium ("Nie wpisuj użytkownika do `.env` i nie
przenoś cudzego koszyka przez publiczny formularz... Do demonstracji powiąż
je z kontami auth kontrolowanym lokalnym skryptem"), demo NIE fabrykuje kont
OAuth ani sesji. Zamiast tego:

```bash
npm run db:seed:ext   # jeśli jeszcze nie uruchomione — tworzy 4 zamówienia demo (Lab 08)
# Zaloguj się RAZ przez GitHub dwoma różnymi kontami (A i B), potem:
npm run link-orders -- email-konta-A@example.com email-konta-B@example.com
```

Skrypt `scripts/link-demo-orders-to-user.ts` przypisuje istniejące,
deterministyczne zamówienia `ORD-2026-0001`/`0002` do konta A i
`ORD-2026-0003`/`0004` do konta B (znalezionych po e-mailu — muszą już
istnieć w bazie, czyli zalogowanie się raz jest warunkiem wstępnym).

**Scenariusze do zweryfikowania u siebie:**

1. Zalogowany jako A, `/order-history` pokazuje tylko `ORD-2026-0001` i
   `0002`.
2. Zalogowany jako A, wejście pod `/order-history/<id-zamówienia-B>`
   (ID znajdziesz w Prisma Studio, tabela `Order`) zwraca **404**, nie błąd
   500 i nie dane konta B.
3. Zmiana `Product.price` lub `Product.name` dla produktu z zamówienia A w
   Prisma Studio — `/order-history/<id>` nadal pokazuje CENĘ Z CHWILI
   ZAKUPU (snapshot w `OrderItem`, nie bieżącą cenę `Product`).
4. Usunięcie produktu powiązanego z zamówieniem (który ma `onDelete:
   SetNull`) — zamówienie i jego pozycja NADAL widoczne, z tym samym
   snapshotem nazwy/kodu/ceny, tylko `productId` staje się `null`.

**Wynik (wklej, co zaobserwowałeś/aś u siebie):**

```
_______________________________
```

## Struktura tras

| Trasa                                   | Opis                                                             |
|------------------------------------------|-------------------------------------------------------------------|
| `/`                                      | Strona główna                                                     |
| `/product-list`                          | Katalog produktów — filtry i sortowanie przez `searchParams`      |
| `/product-list/[id]`                     | Szczegóły produktu (Prisma/PostgreSQL), `generateMetadata`, zawsze dynamiczne (`connection()`, Lab 08) |
| `/product-list/[id]/image`               | Pełna strona ze zdjęciem (bezpośrednie wejście / odświeżenie)     |
| `/product-list/[id]/image` (modal)       | To samo zdjęcie jako modal — Intercepting Route `(.)image`        |
| `/basket`                                | Koszyk własny zalogowanego użytkownika (Lab 09)                   |
| `/order-history`                         | Historia zamówień zalogowanego użytkownika (Lab 09, rozszerzenie) |
| `/order-history/[id]`                    | Szczegóły jednego zamówienia (tylko własne — 404 dla cudzych)     |
| `/api/auth/[...all]`                     | Handler Better Auth — logowanie/wylogowanie/sesja                 |
| `/about`                                  | O projekcie                                                       |
| `/catalog`, `/catalog/[kategoria]`, `/catalog/[kategoria]/[id]` | Catch-all `[[...slug]]` — alternatywna ścieżka do katalogu |
| `/api/products`                           | Read-only REST API (GET, `?type=&stock=&sort=`)                   |
| `*` (nieistniejące)                        | `not-found.tsx` — 404                                             |

### Parametry filtrowania `/product-list`

- `type` — `cpu` \| `gpu` \| `ram` \| `disk` (brak = wszystkie)
- `stock` — `available` \| `unavailable` (brak = wszystkie)
- `sort` — `name` (domyślne) \| `newest`

Przykłady:

```
/product-list?type=gpu&stock=available
/product-list?sort=newest
/product-list?type=ram&sort=newest&stock=unavailable
```

Nieznane/nierozpoznane wartości parametrów (np. literówka, wielokrotne
wystąpienie, pusty parametr) nie wywołują błędu — strona wraca do wartości
domyślnej i wyświetla ostrzeżenie nad formularzem filtrów.

### Reguły sortowania i remisów

- `name`: porównanie bajtowe UTF-8 po `normalize("NFC").toLowerCase()`,
  niezależne od wielkości liter; przy identycznej nazwie remis rozstrzyga
  rosnące `id`.
- `newest`: malejąco po dacie dodania; przy identycznej dacie remis
  rozstrzyga rosnące `id`.

## Dane produktów

`data/products.json` generowane jest deterministycznie (seedowany PRNG
`mulberry32`, `scripts/generate-products.mjs`) — 100 produktów w 4
kategoriach (CPU/GPU/RAM/Dysk), z celowo zduplikowanymi nazwami w obrębie
kategorii oraz częścią produktów o zerowym stanie magazynowym (`amount: 0`,
co 9. produkt). Od Lab 08 ten plik jest już **wyłącznie źródłem importu**
(`prisma/seed.ts`) — działający sklep czyta z PostgreSQL przez Prisma, nie
z JSON.

Warstwa `lib/products/`:

- `types.ts` — typy domenowe
- `validate.ts` — walidacja kształtu danych wejściowych (niezależna od typów
  TS); używana teraz przez `prisma/seed.ts` do walidacji `products.json`
  przed importem
- `sortKey.ts` — `computeNameSortKey` (wspólna funkcja: NFC + lowercase,
  używana zarówno przez seeda do kolumny `nameSortKey`, jak i przez
  komparatory) oraz komparatory `compareByName`/`compareByNewest`
- `format.ts` — formatowanie ceny (`Intl.NumberFormat`) i etykiety kategorii
- `repository.ts` — **(Lab 08)** `PrismaProductRepository` — buduje
  `where`/`orderBy` z kryteriów i czyta z PostgreSQL przez `lib/db.ts`
  (`import "server-only"`); błędy zapytania propagują się, nie są
  przechwytywane
- `id.ts` — walidacja formatu identyfikatora z segmentu `[id]`
- `loadProduct.ts` — łączy walidację id + odczyt z repozytorium; **błędy
  repozytorium nie są przechwytywane** — propagują się do `error.tsx`
- `searchParams.ts` — interpretacja `searchParams` na kryteria + ostrzeżenia

Dodatkowo (Lab 08): `lib/db.ts` — jedna, współdzielona instancja
`PrismaClient` z adapterem `@prisma/adapter-pg` (`server-only`).

## Rozszerzenia opcjonalne

### Lab 06

1. **Read-only API** — `app/api/products/route.ts`, `GET /api/products`
   z walidacją query params (400 przy błędnych wartościach, 500 przy błędzie
   repozytorium).
2. **Loading / Suspense** — `app/product-list/loading.tsx` + celowe
   opóźnienie (`PRODUCT_LIST_DELAY_MS` w `.env.local`, domyślnie 800 ms).
3. **Eksperyment z layoutem** — `VisitCounter` w `app/layout.tsx`: licznik
   kliknięć przetrwa nawigację `<Link>` (ten sam poddrzewo React), ale
   resetuje się przy pełnym przeładowaniu strony.

### Lab 07

1. **Parallel Routes** — slot `@recommended` w `app/product-list/layout.tsx`,
   panel "Polecane" renderowany równolegle z listą produktów.
2. **Intercepting Routes** — `/product-list/[id]/image` jako modal nad listą
   (`@modal/(.)image`) przy nawigacji z `<Link>`, oraz jako pełna strona przy
   bezpośrednim wejściu/odświeżeniu (`image/page.tsx`).

   **Uwaga / znana właściwość Next.js**: miękka nawigacja (`<Link>` /
   `router.push()`) z przechwyconego modala bywa niespójna z czyszczeniem
   slotu równoległego — jest to udokumentowane zachowanie frameworka
   (patrz m.in. zgłoszenia w repozytorium `vercel/next.js`). Zastosowane
   łagodzenie: jawny `@modal/page.tsx` dopasowany dokładnie do
   `/product-list/[id]` (zgodnie z oficjalną dokumentacją — wzorowane na
   przykładzie `@auth/page.tsx` dopasowanym do `/`) oraz pułapka fokusu
   (focus trap) w modalu, która praktycznie uniemożliwia dotarcie do linków
   w tle, gdy modal jest otwarty.
3. **Catch-all** — `app/catalog/[[...slug]]/page.tsx` — pokazuje różnicę
   między `[...slug]` a `[[...slug]]`: wariant opcjonalny (`[[...slug]]`)
   dopasowuje też `/catalog` z zerem segmentów, zwykły `[...slug]` by tego
   nie zrobił.
4. **`generateStaticParams`** *(Lab 07 — usunięte w Lab 08, patrz niżej)*.
   W wersji Lab 07 produkty o ID 1, 17, 34 były prerenderowane statycznie.
   Od Lab 08 ta trasa musi zawsze czytać aktualny stan z bazy, więc
   `generateStaticParams` został usunięty, a strona wymusza dynamiczne
   renderowanie przez `await connection()`.
5. **Tailwind CSS 4** — stylowanie katalogu i szczegółów produktu przez
   `@import "tailwindcss"` w `app/globals.css`, bez zmiany zachowania
   funkcjonalnego stron.

## Weryfikacja builda (Lab 08: wszystko dynamiczne)

Po `npm run build` w logu konsoli trasy czytające z bazy
(`/product-list`, `/product-list/[id]`, `/product-list/[id]/image`,
`/catalog/[[...slug]]`) powinny być oznaczone jako `ƒ` (Dynamic) — każda
z nich wywołuje `await connection()`, więc żadna nie jest statycznie
prerenderowana. To celowa różnica względem rozszerzenia 4 z Lab 07 (patrz
wyżej) — tam trzy konkretne ID miały `●` (SSG); w Lab 08 wymagana jest
zawsze aktualna odpowiedź z bazy.

## Testy

```bash
npm run test
```

Testy jednostkowe (`lib/products/__tests__/`):

- `sortKey.test.ts` — poprawność sortowania po nazwie (bajtowo, UTF-8) i po
  dacie, wraz z rozstrzyganiem remisów po `id`
- `id.test.ts` — walidacja formatu identyfikatora z segmentu `[id]`
- `searchParams.test.ts` — interpretacja `searchParams`, wartości domyślne
  i ostrzeżenia
- `loadProduct.test.ts` — potwierdza, że błędy repozytorium **nie są**
  przechwytywane (propagują się jako odrzucona obietnica, a nie `null`)
- `repository.integration.test.ts` — **(Lab 08)** testy na realnej bazie
  testowej (`DATABASE_URL_TEST`): sortowanie/filtrowanie, trwałość zapisu,
  odrzucenie ujemnej ceny/stanu, duplikatu kodu, nieistniejącej kategorii,
  `RESTRICT` przy usuwaniu kategorii z produktami, propagacja awarii bazy.
  Pomijany automatycznie, gdy `DATABASE_URL_TEST` nie jest ustawione.

Testy jednostkowe i integracyjne koszyka/zamówień (Lab 09,
`lib/cart/__tests__/`, `lib/orders/__tests__/`):

- `validate.test.ts` — walidacja ilości (1..99) i identyfikatorów pozycji
  koszyka, bez dostępu do bazy.
- `service.integration.test.ts` — **(DATABASE_URL_TEST)** tworzenie
  koszyka przy pierwszym `addProduct`, poprawne sumowanie ilości, odrzucenie
  produktu niedostępnego, **dwa równoległe `addProduct` na ostatniej
  sztuce** (dokładnie jedno powodzenie), dwa równoległe `addProduct` przy
  wystarczającym stanie (+2 łącznie), odrzucenie cudzej pozycji koszyka
  przez `setQuantity`/`removeItem` (User A vs User B), odrzucenie ilości
  przekraczającej stan magazynowy i spoza 1..99, `CHECK` bazy jako druga
  linia obrony.
- `repository.integration.test.ts` (w `lib/orders/__tests__/`) —
  **(DATABASE_URL_TEST)** izolacja właściciela: `getOrdersForUser` zwraca
  tylko własne zamówienia, `getOrderForUser` zwraca `null` zarówno dla
  cudzego ID, jak i dla ID nieistniejącego (ten sam wynik — brak wycieku
  informacji), niezmienność snapshotu `OrderItem` niezależnie od `Product`.

Te dwa integracyjne pliki sprawdzają warstwę DANYCH (przyjmują `userId`
jawnie). **Nie dowodzą**, skąd serwer naprawdę wziął tożsamość przy
prawdziwym żądaniu HTTP — to wymaga ręcznej weryfikacji opisanej w sekcji
"Lab 09", bo wymaga uruchomionego serwera Next.js z prawdziwą sesją cookie,
czego nie dało się odtworzyć w tym środowisku (brak Dockera i dostępu do
npm — patrz niżej).

## Ograniczenia

- **To środowisko (sandbox, w którym napisano kod Lab 09) nie ma działającego
  demona Dockera ani dostępu do rejestru npm** — nic z logowania GitHub OAuth,
  migracji Better Auth ani testów integracyjnych koszyka/zamówień nie mogło
  zostać tu faktycznie uruchomione. W szczególności modele
  `Session`/`Account`/`Verification` i ich migracja SQL zostały napisane
  RĘCZNIE wg udokumentowanego schematu Better Auth 1.7.x — koniecznie
  zweryfikuj je przez `npx --no-install auth generate …` u siebie przed
  zastosowaniem migracji na realnej bazie (patrz sekcja "Lab 09" wyżej).
- Rejestracja własnej GitHub OAuth App (Client ID/Secret, callback URL) oraz
  dwa testowe konta GitHub do scenariusza "User A vs User B" muszą zostać
  przygotowane samodzielnie — nie da się tego zrobić z tego środowiska.
- `reserveStock()` (rezerwacja atomowa, rozszerzenie Lab 08 "Zapis
  współbieżny") nie jest wpięte w `addProduct` koszyka — `addProduct` ma
  WŁASNY mechanizm atomowości (`SELECT ... FOR UPDATE` + transakcja, patrz
  `lib/cart/service.ts`), bo musi też utworzyć/znaleźć koszyk i pozycję, nie
  tylko zdekrementować stan pojedynczego produktu.
- Koszyk NIE rezerwuje towaru — `Product.amount` może się zmienić po dodaniu
  do koszyka (np. przez inny proces); to świadoma decyzja zgodna z zakresem
  Lab 09 (rezerwacja na czas realnego checkoutu to osobne zagadnienie, poza
  wybranym rozszerzeniem "Historia użytkownika").
- Pozostałe 3 rozszerzenia Lab 09 (Sesje na wielu urządzeniach, Zapis
  współbieżny koszyka, Checkout transakcyjny) nie zostały zaimplementowane —
  zgodnie z poleceniem zrobiono dokładnie jedno, wymagane minimum.
