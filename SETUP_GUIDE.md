# StreamFlow — Step-by-step setup

## A. Run on your Mac

1. Download and extract `StreamFlow-Project.zip`.
2. Open the extracted `StreamFlow` folder in VS Code.
3. Install Node.js 20 LTS or newer if it is not already installed. Check in Terminal:

   ```bash
   node -v
   npm -v
   ```

4. Open Terminal in the `StreamFlow` project root.
5. Create the backend environment file:

   ```bash
   cp backend/.env.example backend/.env
   ```

6. Install all frontend and backend dependencies:

   ```bash
   npm install
   ```

7. Start the application:

   ```bash
   npm run dev
   ```

8. Open the frontend at `http://localhost:5173`.
9. The backend health check is `http://localhost:4000/api/health`.

## B. Test a direct video URL

1. Paste a direct MP4/WebM URL that you own or are authorized to play.
2. Enter your display name.
3. Select **Create watch room**.
4. The host player opens. Press Play.

## C. Test a video from Downloads or Desktop

1. On the homepage select **Choose a video from your computer**.
2. Choose an MP4 or WebM file from Downloads, Desktop or another folder.
3. Enter your display name and create the room.
4. Wait for the upload to complete. The file is uploaded to the backend's temporary media folder.
5. Share the room invitation link with friends. Their browsers stream the uploaded media from the backend.

The browser does not expose your computer's local file path to other people. The host upload is required for remote participants.

## D. Test with friends on different computers

For friends outside your local computer, deploy the frontend and backend over HTTPS first. Do not send `localhost` links: localhost points to each person's own computer. Configure `VITE_API_URL`, `VITE_SOCKET_URL`, `CLIENT_ORIGIN`, and TURN credentials as described in `README.md` and `docs/PRODUCTION_NOTES.md`.

## E. Stop the development servers

Press `Control + C` in the Terminal where `npm run dev` is running.
