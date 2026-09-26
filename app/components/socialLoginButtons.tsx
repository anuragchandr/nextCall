import { FaGoogle, FaGithub } from "react-icons/fa";

export default function SocialLogin() {
  return (
    <div className="flex items-center gap-4">
      <button
        className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-sm transition hover:bg-slate-800"
      >
        <FaGoogle size={14} />
        Google
      </button>

      <span className="text-slate-400 text-sm">or</span>

      <button
        className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-sm transition hover:bg-slate-800"
      >
        <FaGithub size={14} />
        GitHub
      </button>
    </div>
  );
}
