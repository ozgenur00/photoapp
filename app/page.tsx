"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub?.subscription.unsubscribe();
  }, []);

  const signUp = async () => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) alert(error.message);
    else alert("Check your email to confirm.");
  };

  const signIn = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert(error.message);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const uploadToday = async () => {
    if (!file || !session) return alert("Pick a file & sign in first");
    const user = session.user;
    const today = new Date().toISOString().slice(0, 10); // yyyy-mm-dd
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${user.id}/${today}.${ext}`;

    const { error: upErr } = await supabase.storage.from("photos").upload(path, file, { upsert: true });
    if (upErr) return alert(upErr.message);

    const { error: dbErr } = await supabase
      .from("photos")
      .upsert({ user_id: user.id, date: today, path, caption }, { onConflict: "user_id,date" });
    if (dbErr) return alert(dbErr.message);

    alert("Saved!");
  };

  if (!session) {
    return (
      <div style={{ maxWidth: 420, margin: "4rem auto", fontFamily: "sans-serif" }}>
        <h1>Photo-a-Day</h1>
        <p>Sign up / Sign in</p>
        <input
          placeholder="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ display: "block", marginBottom: 8, width: "100%" }}
        />
        <input
          placeholder="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ display: "block", marginBottom: 8, width: "100%" }}
        />
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={signUp}>Sign up</button>
          <button onClick={signIn}>Sign in</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 520, margin: "4rem auto", fontFamily: "sans-serif" }}>
      <h1>Photo-a-Day</h1>
      <p>Welcome, {session.user.email}</p>
      <button onClick={signOut}>Sign out</button>

      <div style={{ marginTop: 24 }}>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          style={{ display: "block", marginBottom: 8 }}
        />
        <input
          placeholder="caption (optional)"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          style={{ display: "block", marginBottom: 8, width: "100%" }}
        />
        <button onClick={uploadToday}>Save today’s photo</button>
      </div>
    </div>
  );
}
