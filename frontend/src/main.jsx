import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

let csrf = null;
async function request(path, options = {}) {
  const headers = { ...options.headers };
  if (options.method && options.method !== "GET" && csrf)
    headers[csrf.csrfHeader] = csrf.csrfToken;
  const response = await fetch(path, {
    ...options,
    headers,
    credentials: "same-origin",
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      data.message ||
        (response.status === 401
          ? "Please sign in."
          : response.status === 403
            ? "You do not have permission for this action."
            : "The request could not be completed."),
    );
  return data;
}
const json = (body) => ({
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

function Entry({ entry, onSave, onRemove, busy }) {
  const [quantity, setQuantity] = useState(entry.quantity);
  useEffect(() => setQuantity(entry.quantity), [entry.quantity]);
  return (
    <li className="entry">
      <div>
        <strong>{entry.product.name}</strong>
        <p className="muted">
          {entry.verdict}
          {entry.needsReview ? " · Status changed — review this product" : ""}
        </p>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave(entry.id, Number(quantity));
        }}
      >
        <label>
          Quantity for {entry.product.name}
          <input
            aria-label={"Quantity for " + entry.product.name}
            type="number"
            min="1"
            max="999"
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>
        <button disabled={busy}>Save quantity</button>
      </form>
      <button
        className="quiet"
        disabled={busy}
        onClick={() => onRemove(entry.id)}
      >
        Remove
      </button>
    </li>
  );
}

function App() {
  const [session, setSession] = useState(null);
  const [username, setUsername] = useState("demo");
  const [password, setPassword] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState(null);
  const [selected, setSelected] = useState(null);
  const [entries, setEntries] = useState([]);
  const [adminQuery, setAdminQuery] = useState("");
  const [assessments, setAssessments] = useState(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [frontPhoto, setFrontPhoto] = useState(null);
  const [extraPhoto, setExtraPhoto] = useState(null);
  const [saveRequested, setSaveRequested] = useState(false);
  const [extraction, setExtraction] = useState(null);
  const [photoDraft, setPhotoDraft] = useState({
    productName: "",
    description: "",
    manufacturer: "",
    ingredients: "",
    manufacturerAddress: "",
    countryOfOrigin: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function refreshSession() {
    const current = await request("/api/session");
    csrf = current;
    setSession(current);
    if (current.username)
      setEntries(await request("/api/me/shopping-list/entries"));
    else setEntries([]);
    return current;
  }
  useEffect(() => {
    refreshSession().catch((e) => setError(e.message));
  }, []);
  async function run(action) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function refreshList() {
    setEntries(await request("/api/me/shopping-list/entries"));
  }
  function login(event) {
    event.preventDefault();
    run(async () => {
      await request("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ username, password }),
      });
      await refreshSession();
      setPassword("");
      setNotice("Signed in.");
    });
  }
  function logout() {
    run(async () => {
      await request("/api/logout", { method: "POST" });
      setAssessments(null);
      await refreshSession();
      setNotice("Signed out.");
    });
  }
  function doSearch(event) {
    event.preventDefault();
    run(async () => {
      setSearch(
        await request("/api/products?query=" + encodeURIComponent(query)),
      );
      setSelected(null);
    });
  }
  function select(product) {
    run(async () => {
      setSelected(null);
      setSelected(await request("/api/products/" + product.id + "/assessment"));
    });
  }
  function add(productId) {
    run(async () => {
      await request("/api/me/shopping-list/entries", {
        method: "POST",
        ...json({ productId, quantity: 1 }),
      });
      await refreshList();
      setNotice("Product added to your shopping list.");
    });
  }
  function save(id, quantity) {
    run(async () => {
      await request("/api/me/shopping-list/entries/" + id, {
        method: "PATCH",
        ...json({ quantity }),
      });
      await refreshList();
      setNotice("Quantity saved.");
    });
  }
  function remove(id) {
    run(async () => {
      await request("/api/me/shopping-list/entries/" + id, {
        method: "DELETE",
      });
      await refreshList();
      setNotice("Product removed.");
    });
  }
  function clear() {
    run(async () => {
      await request("/api/me/shopping-list/entries", { method: "DELETE" });
      await refreshList();
      setNotice("Shopping list cleared.");
    });
  }
  function extractPhoto(event) {
    event.preventDefault();
    run(async () => {
      const body = new FormData();
      body.append("photo", photo);
      const result = await request("/api/photos", { method: "POST", body });
      setExtraction(result);
      setPhotoDraft({
        productName: result.productName.value,
        description: "",
        manufacturer: result.manufacturer.value,
        ingredients: result.ingredients.value,
        manufacturerAddress: result.manufacturerAddress.value,
        countryOfOrigin: result.countryOfOrigin.value,
      });
      setSelected(null);
      setSaveRequested(false);
      setFrontPhoto(null);
      setExtraPhoto(null);
      setNotice("Packaging text extracted. Review the fields before assessment.");
    });
  }
  function updatePhotoDraft(field, value) {
    setPhotoDraft((current) => ({ ...current, [field]: value }));
  }
  function confirmExtraction(event) {
    event.preventDefault();
    run(async () => {
      const assessment = await request("/api/photos/assess", {
        method: "POST",
        ...json({
          productName: photoDraft.productName,
          manufacturer: photoDraft.manufacturer,
          ingredients: photoDraft.ingredients,
          manufacturerAddress: photoDraft.manufacturerAddress,
          countryOfOrigin: photoDraft.countryOfOrigin,
        }),
      });
      setSelected(assessment);
      setSaveRequested(false);
      setNotice("Assessment complete. Nothing has been saved.");
    });
  }
  function savePhotoProduct(event) {
    event.preventDefault();
    run(async () => {
      const body = new FormData();
      body.append("productName", photoDraft.productName);
      body.append("description", photoDraft.description);
      body.append("manufacturer", photoDraft.manufacturer);
      body.append("ingredients", photoDraft.ingredients);
      body.append("manufacturerAddress", photoDraft.manufacturerAddress);
      body.append("countryOfOrigin", photoDraft.countryOfOrigin);
      body.append("frontView", frontPhoto);
      body.append("packagingView", photo);
      if (extraPhoto) body.append("extraView", extraPhoto);
      const saved = await request("/api/photos/save", { method: "POST", body });
      setSelected(saved);
      setSaveRequested(false);
      setNotice("Product, assessment and selected images saved.");
    });
  }

  return (
    <>
      <header>
        <a className="brand" href="/">
          EatingHalal<span>Packaged food, clearer choices</span>
        </a>
        <span className="eyebrow">University project</span>
      </header>
      <main>
        <section className="intro">
          <p className="eyebrow">Understand what is in your food</p>
          <h1>
            Find a product.
            <br />
            Review the evidence.
          </h1>
          <p>
            Search packaged food, read a stored assessment and keep your own
            shopping list.
          </p>
        </section>
        {session?.demo && (
          <aside className="demo-note">
            <strong>Classroom demonstration</strong>
            <p>
              The seeded demo products and verdicts are synthetic. Packaging
              extraction and generated results must be reviewed and are not a
              halal certification.
            </p>
          </aside>
        )}
        <div className="feedback" aria-live="polite">
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
          {busy && <p>Working…</p>}
        </div>
        <div className="layout">
          <div>
            <section className="panel">
              <h2>Find a product</h2>
              <div className="identification-options">
                <div>
                  <h3>Search by product name</h3>
                  <form className="search" onSubmit={doSearch}>
                    <label htmlFor="query">Product name</label>
                    <div className="inline">
                      <input
                        id="query"
                        required
                        maxLength="100"
                        placeholder="Try Demo Oat Drink"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                      <button disabled={busy}>Search</button>
                    </div>
                  </form>
                </div>
                <div className="photo-option">
                  <p className="option-divider">or</p>
                  <h3>Use a packaging image</h3>
                  <p className="muted">Select an existing image or take a new photo.</p>
                  <button className="quiet" onClick={() => setPhotoOpen(true)}>
                    Use a packaging image
                  </button>
                </div>
              </div>
              {search && (
                <>
                  <p className="muted">{search.sourceMessage}</p>
                  {search.products.length === 0 ? (
                    <p>No matching product was found.</p>
                  ) : (
                    <ul className="products">
                      {search.products.map((product) => (
                        <li key={product.id}>
                          <div>
                            <strong>{product.name}</strong>
                            <p className="muted">
                              {product.brand} · {product.packageDescription}
                            </p>
                            <small>{product.source}</small>
                          </div>
                          <button
                            className="quiet"
                            disabled={busy}
                            onClick={() => select(product)}
                          >
                            View assessment
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {search.photoUploadOffered && (
                    <div className="search-fallback">
                      <p>Try the packaging-image option instead.</p>
                      <button
                        className="quiet"
                        onClick={() => setPhotoOpen(true)}
                      >
                        Upload a packaging photo
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
            {selected && (
              <section className="panel" aria-label="Assessment details">
                <p className="eyebrow">
                  {selected.persisted
                    ? "Stored assessment"
                    : "Temporary assessment — not saved"}
                </p>
                <h2>{selected.product.name}</h2>
                <span className={"verdict " + selected.verdict.toLowerCase()}>
                  {selected.verdict}
                </span>
                <p>{selected.justification}</p>
                {selected.flaggedIngredients?.length > 0 && (
                  <div>
                    <h3>Flagged ingredients</h3>
                    <ul>
                      {selected.flaggedIngredients.map((flag, index) => (
                        <li key={flag.evidence + index}>
                          <strong>{flag.ingredient}</strong> — {flag.classification.toLowerCase()}
                          <br />
                          <span className="muted">Evidence: “{flag.evidence}”</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {selected.confidence > 0 && (
                  <p className="muted">
                    Model confidence: {Math.round(selected.confidence * 100)}%
                  </p>
                )}
                {selected.limitations && <p className="muted">{selected.limitations}</p>}
                <p className="muted">
                  Evidence source: {selected.product.source}. Assessed{" "}
                  {new Date(selected.assessedAt).toLocaleDateString()}.
                </p>
                {selected.product.sourceUrl && (
                  <a
                    href={selected.product.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View product data source
                  </a>
                )}
                <div>
                  <button
                    disabled={
                      busy ||
                      !selected.persisted ||
                      !session?.username ||
                      selected.verdict !== "Halal" ||
                      entries.some(
                        (entry) => entry.product.id === selected.product.id,
                      )
                    }
                    onClick={() => add(selected.product.id)}
                  >
                    Add to shopping list
                  </button>
                </div>
                {!session?.username && (
                  <p className="muted">Sign in to save products.</p>
                )}
                {!selected.persisted && (
                  <div className="save-product">
                    <p>
                      This assessment and its extracted data will be discarded unless
                      you explicitly save the product.
                    </p>
                    {!saveRequested ? (
                      <button
                        className="quiet"
                        disabled={busy}
                        onClick={() => setSaveRequested(true)}
                      >
                        Save this product to the database
                      </button>
                    ) : (
                      <form className="extraction" onSubmit={savePhotoProduct}>
                        <h3>Save product</h3>
                        <p className="muted">
                          Saving requires a product name, description, front view and
                          packaging-information view. A third extra view is optional.
                        </p>
                        <label>
                          Product name
                          <input
                            required
                            maxLength="300"
                            value={photoDraft.productName}
                            onChange={(e) =>
                              updatePhotoDraft("productName", e.target.value)
                            }
                          />
                        </label>
                        <label>
                          Product description
                          <textarea
                            required
                            maxLength="300"
                            rows="3"
                            value={photoDraft.description}
                            onChange={(e) =>
                              updatePhotoDraft("description", e.target.value)
                            }
                          />
                        </label>
                        <label>
                          Product front view
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            required
                            onChange={(e) => setFrontPhoto(e.target.files[0])}
                          />
                        </label>
                        <p className="muted">
                          Packaging-information view: {photo?.name || "not selected"}
                        </p>
                        <label>
                          Extra product view (optional)
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => setExtraPhoto(e.target.files[0])}
                          />
                        </label>
                        <button
                          disabled={
                            busy ||
                            !session?.username ||
                            !frontPhoto ||
                            !photo
                          }
                        >
                          Save product and images
                        </button>
                        {!session?.username && (
                          <p className="muted">Sign in before saving to the database.</p>
                        )}
                      </form>
                    )}
                  </div>
                )}
              </section>
            )}
            {photoOpen && (
              <section className="panel">
                <h2>Packaging photo</h2>
                <p>
                  Choose a JPEG, PNG or WebP image from your gallery or camera.
                  HEIC images are not supported. The original image and result are
                  not stored unless you later choose the explicit save option.
                </p>
                <form onSubmit={extractPhoto}>
                  <label>
                    Packaging image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      required
                      onChange={(e) => {
                        setPhoto(e.target.files[0]);
                        setExtraction(null);
                        setSelected(null);
                        setSaveRequested(false);
                      }}
                    />
                  </label>
                  <button disabled={busy || !photo}>Extract product details</button>
                </form>
                {extraction && (
                  <form className="extraction" onSubmit={confirmExtraction}>
                    <h3>Review extracted information</h3>
                    {extraction.missingFields.length > 0 && (
                      <p className="error">
                        Ingredients are required before assessment. Review or enter them
                        from the packaging.
                      </p>
                    )}
                    <label>
                      Product name (optional)
                      <input
                        maxLength="300"
                        value={photoDraft.productName}
                        onChange={(e) => updatePhotoDraft("productName", e.target.value)}
                      />
                    </label>
                    <label>
                      Manufacturer (optional)
                      <input
                        maxLength="300"
                        value={photoDraft.manufacturer}
                        onChange={(e) => updatePhotoDraft("manufacturer", e.target.value)}
                      />
                    </label>
                    <label>
                      Manufacturer address (optional)
                      <input
                        maxLength="500"
                        value={photoDraft.manufacturerAddress}
                        onChange={(e) =>
                          updatePhotoDraft("manufacturerAddress", e.target.value)
                        }
                      />
                    </label>
                    <label>
                      Country of origin (optional)
                      <input
                        maxLength="100"
                        value={photoDraft.countryOfOrigin}
                        onChange={(e) =>
                          updatePhotoDraft("countryOfOrigin", e.target.value)
                        }
                      />
                    </label>
                    <label>
                      Ingredients
                      <textarea
                        required
                        maxLength="10000"
                        rows="5"
                        value={photoDraft.ingredients}
                        onChange={(e) => updatePhotoDraft("ingredients", e.target.value)}
                      />
                    </label>
                    <details>
                      <summary>Recognised text and confidence</summary>
                      <pre>{extraction.rawText}</pre>
                      <p className="muted">
                        Ingredient confidence:{" "}
                        {Math.round(extraction.ingredients.confidence * 100)}%
                      </p>
                      {extraction.uncertainFragments?.length > 0 && (
                        <p className="muted">
                          Uncertain OCR fragments: {extraction.uncertainFragments.join(" · ")}
                        </p>
                      )}
                    </details>
                    <button disabled={busy}>Confirm and assess product</button>
                  </form>
                )}
              </section>
            )}
          </div>
          <div>
            <section className="panel">
              <h2>{session?.username ? "Your account" : "Sign in"}</h2>
              {session?.username ? (
                <>
                  <p>
                    Signed in as <strong>{session.username}</strong>.
                  </p>
                  <button className="quiet" disabled={busy} onClick={logout}>
                    Sign out
                  </button>
                </>
              ) : (
                <form onSubmit={login}>
                  <label>
                    Username
                    <input
                      autoComplete="username"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </label>
                  <button disabled={busy || !session}>Sign in</button>
                </form>
              )}
              {session?.demo && (
                <p className="muted">
                  Local demo accounts: demo, other, admin.
                  <br />
                  Password: demo-password.
                </p>
              )}
            </section>
            <section className="panel">
              <div className="section-heading">
                <h2>Shopping list</h2>
                {entries.length > 0 && (
                  <button className="quiet" disabled={busy} onClick={clear}>
                    Clear list
                  </button>
                )}
              </div>
              {!session?.username ? (
                <p className="muted">Sign in to view your personal list.</p>
              ) : entries.length === 0 ? (
                <p>Your shopping list is empty.</p>
              ) : (
                <ul className="entries">
                  {entries.map((entry) => (
                    <Entry
                      key={entry.id}
                      entry={entry}
                      busy={busy}
                      onSave={save}
                      onRemove={remove}
                    />
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
        {session?.admin && (
          <section className="panel">
            <h2>Stored assessment administration</h2>
            <p className="muted">
              Read-only review for authorised administrators.
            </p>
            <form
              className="inline"
              onSubmit={(e) => {
                e.preventDefault();
                run(async () =>
                  setAssessments(
                    await request(
                      "/api/admin/assessments?query=" +
                        encodeURIComponent(adminQuery),
                    ),
                  ),
                );
              }}
            >
              <label>
                Assessment search
                <input
                  value={adminQuery}
                  onChange={(e) => setAdminQuery(e.target.value)}
                />
              </label>
              <button disabled={busy}>Find assessments</button>
            </form>
            {assessments &&
              (assessments.length === 0 ? (
                <p>No matching assessments.</p>
              ) : (
                <ul className="products">
                  {assessments.map((a) => (
                    <li key={a.id}>
                      <div>
                        <strong>{a.product.name}</strong>
                        <p>
                          {a.verdict} · {a.justification}
                        </p>
                      </div>
                      <button
                        className="quiet"
                        onClick={() =>
                          run(async () =>
                            setSelected(
                              await request("/api/admin/assessments/" + a.id),
                            ),
                          )
                        }
                      >
                        Review details
                      </button>
                    </li>
                  ))}
                </ul>
              ))}
          </section>
        )}
        <footer>
          External product records:{" "}
          <a href="https://world.openfoodfacts.org">Open Food Facts</a>,
          licensed under{" "}
          <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>.
          Provider labels are evidence, not verified EatingHalal verdicts.
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
