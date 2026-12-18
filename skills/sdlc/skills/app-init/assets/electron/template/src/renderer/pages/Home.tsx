import { APP } from "../../shared/app.js";

/** The first page. Replace it with the app's real home. */
export function Home() {
  return (
    <>
      <h1>{APP.name}</h1>
      <p className="muted">@@APP_DESCRIPTION@@</p>
    </>
  );
}
