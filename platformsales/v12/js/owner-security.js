/* Acciones administrativas exclusivas del superadmin Moisés. */
window.resetShannonOwnerPassword = async function () {
  const password = document.getElementById("owner-shannon-new-password")?.value || "";
  const confirm = document.getElementById("owner-shannon-confirm-password")?.value || "";
  const status = document.getElementById("owner-shannon-password-status");
  const say = (message, bad = false) => { if (status) { status.textContent = message; status.style.color = bad ? "#fca5a5" : ""; } };
  const session = window.nohvaGetSession?.();
  if (!session?.user || (session.user.email || "").toLowerCase() !== "moises@nohvastore.com" || !window.nohvaIsSuperadmin?.()) {
    say("Acceso denegado. Solo el superadmin Moisés puede realizar este cambio.", true); return;
  }
  if (password.length < 8 || password.length > 128) { say("Usa una contraseña de entre 8 y 128 caracteres.", true); return; }
  if (password !== confirm) { say("Las contraseñas no coinciden.", true); return; }
  if (!window.confirm("¿Restablecer la contraseña de shannon@nohvastore.com? La contraseña anterior dejará de funcionar.")) return;
  say("Actualizando contraseña…");
  try {
    const { data, error } = await window.nohvaSupabase.functions.invoke("owner-reset-shannon-password", { body: { password } });
    if (error) throw error;
    if (!data?.success) throw new Error(data?.error || "No se pudo completar el cambio.");
    document.getElementById("owner-shannon-new-password").value = "";
    document.getElementById("owner-shannon-confirm-password").value = "";
    say("Contraseña actualizada correctamente. Shannon ya puede iniciar sesión con la nueva contraseña.");
  } catch (error) { say(error?.message || "No se pudo actualizar la contraseña.", true); }
};
