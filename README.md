# Lendora frontend

Install dependencies and run the React application:

```powershell
npm install
npm run dev
```

The resource management pages use the Django API at `http://localhost:8000` by default. Set `VITE_API_URL` in a local frontend `.env` file when the backend runs at another origin. The shared Axios client attaches the existing access token, refreshes expired sessions, and sends image uploads as multipart form data.

Resource routes:

- `/resources` — search and filter community resources
- `/resources/:id` — resource details and image gallery
- `/resources/new` — create a resource
- `/resources/:id/edit` — edit a resource and its images
- `/my-resources` — manage your listings
- `/admin/resources` — administer all listings
- `/manage-categories` — administer resource categories

Run `npm run build` and `npm run lint` to validate the frontend.
