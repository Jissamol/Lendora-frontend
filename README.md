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

Discovery includes category, availability, area, city/state, and nearby-radius filters (1, 5, 10, 25 km or a custom radius), distance sorting, and list/map views. OpenStreetMap tiles and React Leaflet display nearby listings with images and availability previews. Users can pick a point on the map or enter coordinates manually; browser geolocation is optional and permission is requested only after the user activates it. A saved preferred location is private to the signed-in account; the selected viewer location is otherwise kept in memory and is not written to the URL.

Resource coordinates should represent a neighborhood center, never a home address. Exact resource coordinates are available only to the owner/admin; public map coordinates are rounded to two decimal places. City/state and an approximate area can be displayed publicly. Listings without coordinates remain visible in list view but have no map marker.

Map tiles use the OpenStreetMap tile service with attribution. This implementation does not call Nominatim; review the OSM tile usage policy and choose an appropriate provider before operating at significant traffic levels.

Borrowing workflow:

- Available resource details include an authenticated borrow-request form with requested dates, a lender message and optional purpose.
- Borrower dashboards show submitted requests, current loans and request history; lender dashboards show incoming requests and active loans. Both dashboards also expose the other side of the workflow so an account can lend and borrow.
- Request details are available at `/borrow-requests/:id`. Borrowers can cancel pending requests and request returns for active/overdue loans. Resource owners can approve or reject pending requests and confirm returns.
- The frontend uses the shared authenticated Axios client and displays backend validation, availability and booking-conflict errors.

Run `npm run build` and `npm run lint` to validate the frontend.
