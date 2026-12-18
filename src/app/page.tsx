import { redirect } from "next/navigation";
import { SIGN_IN_PATH } from "@/features/auth/paths";

// The proxy sends visitors on before this renders; sign in passes signed-in users to the app.
export default function HomePage() {
  redirect(SIGN_IN_PATH);
}
