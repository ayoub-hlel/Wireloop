import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// Organization settings now opens as a popup over the projects dashboard.
// Keep this URL working as a deep link by forwarding it to the popup trigger.
export const load: PageLoad = ({ params }) => {
  throw redirect(307, `/projects?orgSettings=${encodeURIComponent(params.slug)}`);
};
