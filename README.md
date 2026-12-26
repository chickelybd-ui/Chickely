# Chickely website + admin panel

Kono build step nai. `public/` folder tai puro website.

- Website: `/`
- Admin panel: `/admin`
- `public/firebase-config.js` khali thakle demo mode, data shudhu oi browser e thake.

## 1. Firebase (database + admin login)

1. https://console.firebase.google.com e **Create a project**.
2. **Firestore Database > Create database > Production mode**. Region: Singapore ba Mumbai.
3. Firestore er **Rules** tab e `firestore.rules` file er shob lekha paste kore **Publish**.
4. **Authentication > Get started > Email/Password** on korun. Tarpor **Users > Add user** diye nijer email ar password din.
5. **Project settings > General > Your apps > Web (</>)** e app banan. `apiKey`, `authDomain`, `projectId`, `appId` copy kore `public/firebase-config.js` e boshan.

Firebase Storage lagbe na, tai free (Spark) plan ei chole. Chobi browser ei choto hoye Firestore e save hoy.

## 2. GitHub

GitHub e notun repository banan, tarpor ei folder er **bhitorer** shob file upload korun (`public` folder jeno root e thake).

```
git init
git add .
git commit -m "Chickely website"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/chickely.git
git push -u origin main
```

## 3. Cloudflare (hosting)

1. Cloudflare dashboard > **Workers & Pages > Create** > GitHub repo connect korun.
2. Jodi **Pages** select koren: Build command khali, Output directory `public`.
3. Jodi **Workers** select koren: Build command khali, Deploy command `npx wrangler deploy`. Project er naam `chickely` rakhun, ba `wrangler.jsonc` er `name` miliye nin.
4. Nijer domain thakle **Custom domains** e add korun.

GitHub e protibar push korle site nije nijei update hobe.

## 4. Prothom admin login

1. `yoursite.com/admin` e giye step 1.4 er email/password diye login korun.
2. Screen e ekta ID dekhabe. Firestore e `admins` naame collection banan, **Document ID** te oi ID ta boshan, jekono ekta field din (jemon `name`: `Owner`).
3. Page e **I added it, check again** chapun.
4. **Load starter menu** chapun, tarpor nijer menu, dam, phone, address boshan.

Aro staff lagle: Authentication e user add korun, tarpor `admins` e tar ID add korun.

## Admin theke ja ja bodlano jay

| Page | Ki ki |
| --- | --- |
| Orders | Notun order (shobdo shoho), status, order newa on/off |
| Menu items | Naam, dam, purono dam, ojon, chobi, rong, stock |
| Categories | Menu boi er page, rong, chobi |
| Home slides | Boro word, rong, 4 ta porjonto chobi |
| Offers | Offer poster, dam, chobi |
| Text and nav | Nav menu er naam, order, on/off, shob heading ar text, spice level |
| Shop settings | Logo, phone, address, delivery area ar fee, bKash/Nagad number, social link |
| Backup | Download, restore |

## Jene rakhun

- bKash/Nagad payment **manual**: customer taka pathiye transaction ID dey, apni nijer app e miliye nin. Automatic gateway lagle merchant account lagbe.
- Customer er browser e total hishab hoy. Dam menu r shathe na mille admin order e holud warning dekhabe.
- Fake order beshi ashle Firebase **App Check** on korun.
- Sample menu, dam ar offer gulo udahoron. Live korar age nijer gulo boshan.
- Local e dekhte: `python3 -m http.server -d public` (module file, tai double click e khulbe na).

Fonts: Caprasimo ar Baloo Da 2 (SIL Open Font License). Physics: matter-js (MIT).
