import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";

// 🔥 FIREBASE
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAbGBCMP3SDtDrHxNzpefHo2MAkdKMBw_c",
  authDomain: "norvel-co-1e258.firebaseapp.com",
  projectId: "norvel-co-1e258",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

function WatchCard({ watch, isAdmin, onDelete, onToggleSold }) {
  const [activeImage, setActiveImage] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  // 🔥 FILTER BROKEN IMAGES AUTOMATICALLY
  const [validImages, setValidImages] = useState(watch.images || []);

  useEffect(() => {
    setValidImages(watch.images || []);
  }, [watch.images]);

  const removeImage = (badUrl) => {
    setValidImages((prev) => prev.filter((img) => img !== badUrl));
  };

  const mainIndex = Math.min(activeImage, (validImages?.length || 1) - 1);

  return (
    <>
      <div className="bg-neutral-900 rounded-2xl overflow-hidden relative shadow-xl">

        {/* SOLD BADGE */}
        {watch.sold && (
          <div className="absolute top-3 left-3 z-50 bg-black/80 text-white px-3 py-1 text-xs tracking-widest border border-white">
            SOLD
          </div>
        )}

        <div className="absolute inset-0 rounded-2xl p-[1px] bg-gradient-to-br from-gray-200/80 via-gray-400/60 to-gray-200/80 z-0 pointer-events-none">
          <div className="h-full w-full rounded-2xl bg-transparent" />
        </div>

        <span className="absolute -top-1 -left-1 text-gray-300 text-xs z-10">✦</span>
        <span className="absolute -top-1 -right-1 text-gray-300 text-xs z-10">✦</span>
        <span className="absolute -bottom-1 -left-1 text-gray-300 text-xs z-10">✦</span>
        <span className="absolute -bottom-1 -right-1 text-gray-300 text-xs z-10">✦</span>

        {validImages && validImages.length > 0 ? (
          <img
            src={validImages[mainIndex]}
            onError={() => removeImage(validImages[mainIndex])}
            className="w-full h-64 object-contain bg-black relative z-10 pointer-events-none"
          />
        ) : (
          <div className="w-full h-80 flex items-center justify-center bg-black text-gray-500">
            No Image
          </div>
        )}

        {validImages && validImages.length > 1 && (
          <div className="grid grid-cols-5 gap-1.5 p-2 relative z-10">
            {validImages.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImage(i)}
                className={`rounded overflow-hidden border ${i === mainIndex ? "border-white" : "border-gray-700"}`}
              >
                <img src={img} onError={() => removeImage(img)} className="w-full h-12 object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="p-3 relative z-10">
          <h4 className="text-base font-semibold text-white">{watch.name}</h4>
          <p className="text-gray-400">{watch.price}</p>
          <p className="text-sm text-gray-300 mt-1">{watch.condition}</p>

          <a
            href="https://www.instagram.com/norvelwatchco/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 block w-full bg-white text-black text-center py-2 rounded-xl cursor-pointer"
          >
            DM Now
          </a>

          {isAdmin && (
            <>
              <button
                onClick={() => onToggleSold(watch)}
                className="mt-3 w-full border border-yellow-400 text-yellow-300 py-1 rounded"
              >
                {watch.sold ? "Mark as Available" : "Mark as SOLD"}
              </button>

              <button
                onClick={() => onDelete(watch.id)}
                className="mt-3 w-full border border-red-500 text-red-400 py-1 rounded"
              >
                Remove Listing
              </button>
            </>
          )}
        </div>
      </div>

      {fullscreen && (
        <div
          className="fixed inset-0 bg-black flex items-center justify-center"
          onClick={() => setFullscreen(false)}
        >
          <img src={validImages?.[mainIndex]} className="max-w-full max-h-full" />
        </div>
      )}
    </>
  );
}

export default function NorvelWebsite() {
  const [page, setPage] = useState("home");
  const [email, setEmail] = useState("");
  const [saved, setSaved] = useState(false);
  const [watches, setWatches] = useState([]);

  const [user, setUser] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const isAdmin = !!user;

  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
        setShowAdmin((p) => !p);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
    } catch {
      alert("Login failed");
    }
  };

  const handleLogout = () => signOut(auth);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "Watches"), (snapshot) => {
      const data = snapshot.docs.map((doc) => {
        const raw = doc.data();

        let images = raw.images || raw.Images;

        if (typeof images === "string") {
          images = images.split(",").map((i) => i.trim()).filter(Boolean);
        }

        if (Array.isArray(images)) {
          images = images.map((url) => {
            if (!url) return url;

            if (url.includes("imgur.com") && !url.includes("i.imgur.com")) {
              const id = url.split("/").pop();
              if (id.includes(".")) {
                return `https://i.imgur.com/${id}`;
              }
              return `https://i.imgur.com/${id}.jpg`;
            }

            return url;
          });
        }

        const name = raw.name || raw.Name || "Unnamed Watch";
        const condition = raw.condition || raw.Condition || "";
        const price = raw.price || raw.Price || "DM for best price";

        // 🔥 remove last image for specific problematic watch
        if (name.toLowerCase().includes("tudor black bay 58 2021") && Array.isArray(images)) {
          images = images.slice(0, -1);
        }

        return { id: doc.id, ...raw, name, condition, price, images, sold: raw.sold || false };
      });

      const sorted = data.sort((a, b) => (a.sold === b.sold ? 0 : a.sold ? 1 : -1));

      setWatches(sorted);
    });

    return () => unsub();
  }, []);

  const [newWatch, setNewWatch] = useState({ name: "", condition: "", images: "" });

  const addWatch = async () => {
    const images = newWatch.images.split(",").map((i) => i.trim());

    await addDoc(collection(db, "Watches"), {
      name: newWatch.name,
      price: "DM for best price",
      condition: newWatch.condition,
      images,
      sold: false,
    });

    setNewWatch({ name: "", condition: "", images: "" });
  };

  const deleteWatch = async (id) => {
    await deleteDoc(doc(db, "Watches", id));
  };

  const toggleSold = async (watch) => {
    await updateDoc(doc(db, "Watches", watch.id), {
      sold: !watch.sold,
    });
  };

  const handleSignup = () => {
    if (!email) return;
    setSaved(true);
    setEmail("");
  };

  return (
    <div className="text-white min-h-screen bg-cover bg-center" style={{ backgroundImage: "url('https://i.imgur.com/NZeiZhC.jpg')", fontFamily: "Cinzel, serif" }}>
      <div className="bg-black/40 min-h-screen">

        <header className="flex justify-between p-6 border-b border-gray-800">
          <h1 onClick={() => setPage("home")} className="cursor-pointer text-xl tracking-widest">NORVEL WATCH CO.</h1>
          <div className="space-x-6">
            <button onClick={() => setPage("home")} className="outline-none focus:ring-2 focus:ring-gray-400 transition">Home</button>
            <button onClick={() => setPage("inventory")} className="outline-none focus:ring-2 focus:ring-gray-400 transition">Inventory</button>
            <button onClick={() => setPage("policy")} className="outline-none focus:ring-2 focus:ring-gray-400 transition">Policies</button>
          </div>
        </header>

        {page === "home" && (
          <section className="text-center py-20 px-6">
            <motion.h2
              className="text-4xl md:text-5xl mb-6 font-semibold tracking-[0.35em] text-transparent bg-clip-text bg-gradient-to-r from-gray-200 via-white to-gray-300"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              NORVEL
            </motion.h2>

            <div className="flex justify-center items-center gap-4 mb-6">
              <div className="h-px w-16 bg-gray-500/60" />
              <span className="text-gray-400 text-xs tracking-widest">WATCH CO.</span>
              <div className="h-px w-16 bg-gray-500/60" />
            </div>

            <p className="mb-2 text-gray-300">Crafted for collectors who demand precision, condition, and authenticity.</p>
            <p className="mb-6 text-gray-400">Every piece is hand-selected to meet the highest standards.</p>

            <p className="mb-6 text-gray-300">Join for watch drops</p>

            <div className="flex justify-center gap-2">
              <input value={email} onChange={(e) => setEmail(e.target.value)} className="p-2 bg-black border border-gray-700 outline-none focus:ring-2 focus:ring-gray-400 transition" placeholder="Enter email" />
              <button onClick={handleSignup} className="bg-white text-black px-4 rounded outline-none focus:ring-2 focus:ring-gray-400 transition">Sign up</button>
            </div>

            {saved && <p className="mt-3 font-bold">You're on the list</p>}

            <div className="mt-12 w-full px-6">
              <h3 className="mb-6 text-xl text-left">Recent Listings</h3>
              <div className="grid sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {watches.map((watch) => (
                  <WatchCard key={watch.id} watch={watch} isAdmin={isAdmin} onDelete={deleteWatch} onToggleSold={toggleSold} />
                ))}
              </div>
            </div>
          </section>
        )}

        {page === "inventory" && (
          <section className="p-6">

            {showAdmin && !isAdmin && (
              <div className="mb-6 p-4 border border-gray-700 rounded">
                <h3 className="mb-3">Admin Login</h3>
                <input placeholder="Email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} className="block mb-2 p-2 bg-black border w-full" />
                <input type="password" placeholder="Password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} className="block mb-2 p-2 bg-black border w-full" />
                <button onClick={handleLogin} className="bg-white text-black px-4 py-1 rounded outline-none focus:ring-2 focus:ring-gray-400 transition">Login</button>
              </div>
            )}

            {isAdmin && (
              <div className="mb-6 p-4 border border-gray-700 rounded">
                <h3 className="mb-3">Add Listing</h3>
                <input placeholder="Name" value={newWatch.name} onChange={(e) => setNewWatch({ ...newWatch, name: e.target.value })} className="block mb-2 p-2 bg-black border w-full" />
                <input placeholder="Condition" value={newWatch.condition} onChange={(e) => setNewWatch({ ...newWatch, condition: e.target.value })} className="block mb-2 p-2 bg-black border w-full" />
                <input placeholder="Image URLs" value={newWatch.images} onChange={(e) => setNewWatch({ ...newWatch, images: e.target.value })} className="block mb-2 p-2 bg-black border w-full" />
                <button onClick={addWatch} className="bg-white text-black px-4 py-1 rounded outline-none focus:ring-2 focus:ring-gray-400 transition">Add Watch</button>
                <button onClick={handleLogout} className="ml-2 border px-3 py-1 rounded outline-none focus:ring-2 focus:ring-gray-400 transition">Logout</button>
              </div>
            )}

            <div className="grid sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {watches.map((watch) => (
                <WatchCard key={watch.id} watch={watch} isAdmin={isAdmin} onDelete={deleteWatch} onToggleSold={toggleSold} />
              ))}
            </div>
          </section>
        )}

        {page === "policy" && (
          <section className="p-10 text-gray-300">
            <h2 className="text-2xl mb-4 text-white">Policies</h2>

            <p className="mb-3">All watches are guaranteed authentic.</p>

            <p className="mb-3">
              We collect customer information including email, first name, and last name for the purpose of communication, order processing, and updates.
            </p>

            <p className="mb-3">
              Not all sales are final. Refunds may be accepted on a case-by-case basis. All approved returns must be shipped back at the customer’s expense.
            </p>

            <p>
              By purchasing from Norvel Watch Co., you agree to these terms.
            </p>
          </section>
        )}

        <section className="text-center py-12 border-t border-gray-800">
          <h3 className="text-xl mb-4">Contact</h3>
          <p className="text-gray-300">Phone: <a href="tel:7863260215" className="text-white">786-326-0215</a></p>
          <p className="text-gray-300 mt-2">Email: <a href="mailto:norvelwatchandco@gmail.com" className="text-white">norvelwatchandco@gmail.com</a></p>
        </section>

      </div>
    </div>
  );
}
