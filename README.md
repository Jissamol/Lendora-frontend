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
- `/favorites` — view and remove saved resources
- `/resources/new` — create a resource
- `/resources/:id/edit` — edit a resource and its images
- `/my-resources` — manage your listings
- `/admin/resources` — administer all listings
- `/manage-categories` — administer resource categories

Discovery filters include category, condition, availability, approximate area, and sorting. Browser geolocation is optional; when granted, it is used in memory to request approximate distance sorting/filtering and is not written to the URL. Add only neighborhood-center coordinates to resource listings; precise coordinates are never returned to other users.

Borrowing workflow:

- Available resource details include an authenticated borrow-request form with requested dates, a lender message and optional purpose.
- Borrower dashboards show submitted requests, current loans and request history; lender dashboards show incoming requests and active loans. Both dashboards also expose the other side of the workflow so an account can lend and borrow.
- Request details are available at `/borrow-requests/:id`. Borrowers can cancel pending requests and request returns for active/overdue loans. Resource owners can approve or reject pending requests and confirm returns.
- The frontend uses the shared authenticated Axios client and displays backend validation, availability and booking-conflict errors.

Run `npm run build` and `npm run lint` to validate the frontend.
