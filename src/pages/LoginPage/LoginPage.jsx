import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSession } from "@/context/SessionProvider";
import { userMessage } from "@/api/errors";
import { toast_error, toast_warn } from "@/utils/Toasts";
import { EMAIL_RE } from "@/models/profileModel";
import AuthLayout from "@/components/AuthLayout/AuthLayout";
import FormField from "@/components/FormField/FormField";

const LoginPage = () => {
  const { login, notice, clearNotice } = useSession();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (notice) {
      toast_warn(notice);
      clearNotice();
    }
  }, [notice, clearNotice]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!EMAIL_RE.test(email.trim())) {
      toast_error("Adresa de email nu este validă.");
      return;
    }
    if (!password) {
      toast_error("Introdu parola.");
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      toast_error(userMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      subtitle="Intră în cont"
      footer={
        <>
          Nu ai cont? <Link to="/inregistrare">Creează unul</Link>
          <br />
          Administrezi un cămin nou? <Link to="/camin-nou">Înregistrează-l</Link>
        </>
      }
    >
      <form className="auth-page__card" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
        />
        <FormField
          label="Parolă"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={loading}
        />

        <Link to="/password/forgot" className="auth-page__forgot">
          Ai uitat parola?
        </Link>

        <button type="submit" className="auth-page__submit" disabled={loading}>
          {loading ? "Se încarcă..." : "Intră în cont"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
