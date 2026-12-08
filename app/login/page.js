import { redirect } from 'next/navigation';

// Old address. There is one login page now: /auth
export default function LoginPage() {
    redirect('/auth');
}
