# Simple To-Do

Simpleng web app (Python, walang dagdag na library) na pinapatakbo gamit ang Docker sa Arcane.

## 1. I-upload sa GitHub

1. Sa github.com, pindutin ang **New repository**, pangalanan ng `simple-todo`.
2. Pindutin ang **uploading an existing file** at i-drag ang laman ng folder (kasama ang folder na `static`).
3. Pindutin ang **Commit changes**.

Dapat nasa pinaka-itaas (root) ng repo ang `compose.yaml` at `Dockerfile`.

## 2. Ikonekta sa Arcane

1. **Customization → Git Repositories → Add Repository**
   - Repository URL: `https://github.com/USERNAME/simple-todo.git`
   - Authentication: wala kung public. Kung private, gumamit ng GitHub access token.
2. Pumunta sa **Projects**, buksan ang dropdown sa tabi ng **Create Project**, piliin ang **From Git Repo**.
   - Sync direction: `Pull`
   - Sync Name: `simple-todo`
   - Target Type: `Project`
   - Git Repository: ang idinagdag mo
   - Branch: `main`
   - Compose File Path: `compose.yaml`
   - **Sync Files: I-ON** (kailangan para makopya ang Dockerfile at code)
3. I-save at i-sync.
4. Buksan ang project at pindutin ang **Build & Deploy**.
5. Buksan sa browser: `http://IP-NG-SERVER:8080`

## Kung may problema

- **Port already in use**: sa environment variables ng project, ilagay ang `APP_PORT=8090`, tapos i-deploy ulit.
- **Dockerfile not found**: siguraduhing naka-ON ang **Sync Files** at nasa root ang mga file.
- **May binago ka sa code**: i-sync ulit, tapos **Build & Deploy**.

## Patakbuhin nang walang Arcane

    docker compose up -d --build

## Paalala

Walang login ang app na ito. Gamitin lang sa sariling network, huwag i-expose sa internet.
