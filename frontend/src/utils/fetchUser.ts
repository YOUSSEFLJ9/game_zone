// Moved out of the login page: a Next.js page file may only export the page.
import { fetchWithAuth } from "@/utils/fetchWithAuth";

export async function fetchUser() {
  
	try {
		const response = await fetchWithAuth('/api/auth/session', {
		});
		if (response.ok) {
			const data = await response.json();
			return data;
		}
     else {
			console.log('Failed to fetch user:', response.statusText);
			return null;
		}
    
	} catch (error) {
		console.log('Error fetching user:', error);
		return null;
	}
}
