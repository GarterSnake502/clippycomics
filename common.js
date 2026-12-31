// shortcut for document.getElementById
const ee = (id) => document.getElementById(id);
const msPerDay = 1000 * 60 * 60 * 24;
// --- Manage Cookies --- //
function setCookie(cname, cvalue, exdays) {
  const d = new Date();
  d.setTime(d.getTime() + (exdays * msPerDay));
  let expires = "expires="+ d.toUTCString();
  document.cookie = cname + "=" + cvalue + ";" + expires + ";path=/";
}
function getCookie(cname) {
  let name = cname + "=";
  let decodedCookie = decodeURIComponent(document.cookie);
  let ca = decodedCookie.split(';');
  for(let i = 0; i <ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) == ' ') {
      c = c.substring(1);
    }
    if (c.indexOf(name) == 0) {
      return c.substring(name.length, c.length);
    }
  }
  return "";
}
// --- Visit Counter --- //
async function loadVisitCounter() {
  // add url parameter "excludevisit" to set device as non-incrementing visit
  const excludeParam = new URLSearchParams(window.location.search).get('excludevisit');
  if (excludeParam === "true") {
    localStorage.setItem("excludevisit", "true");
    return;
  }
  else if (excludeParam === "false") localStorage.setItem("excludevisit", "false");
  if (localStorage.getItem("excludevisit") === "true") sessionStorage.setItem("visited", "true"); // don't append visit

  const counter = document.getElementById("visitcounter");
  if (!counter) return;

  const visited = sessionStorage.getItem("visited");

  const response = await fetch(
      "https://cc-comments-api.trouttrifle.workers.dev/visits",
      { method: visited ? "GET" : "POST" }
  );

  if (!response.ok) return;

  const data = await response.json();

  sessionStorage.setItem("visited", "true");

  counter.textContent = `${data.count} visits since January 1, 2027`;
  console.log(counter.textContent);
}

loadVisitCounter().catch(console.error);
