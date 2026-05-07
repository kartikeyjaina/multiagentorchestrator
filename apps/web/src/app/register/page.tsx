import { AuthPanel } from "../../components/auth/auth-panel";

export default function RegisterPage() {
  return (
    <div className="min-h-screen px-4 py-10 md:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-80px)] max-w-7xl items-center">
        <AuthPanel mode="register" />
      </div>
    </div>
  );
}
