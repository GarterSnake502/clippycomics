const maxDate = new Date(); // how far the user can go right (by default, can't go past today (so the user can't look ahead))
maxDate.setHours(0, 0, 0, 0); // normalize hours to midnight for comparison
const minDate = new Date(2026, 11, 30);
const currDate = new Date(maxDate);
const maxIndex = 365; // ENTER COMIC COUNT HERE

var bookmark = 0;
let activeComicId = null;

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// --- Manage Comic Display --- //
function formatDate(date) {
  return new Intl.DateTimeFormat()
    .format(date)
    .replace(/\//g, '-'); // instead of 01/01/26, does 1-1-26
}
async function displayComicAtDate(date) {
  const dayIndex = Math.round((date - minDate) / msPerDay);
  const dateFormatted = formatDate(date);

  ee('datelabel').innerText = dateFormatted;
  ee('comicdiv').src = './img/' + dayIndex + '.jpg';
  // cache next and previous comic strips
  ee('prevcomicdiv').src = './img/' + (dayIndex - 1) + '.jpg';
  ee('nextcomicdiv').src = './img/' + (dayIndex + 1) + '.jpg';

  activeComicId = dayIndex;

  displayComments(dayIndex);
  loadTranscript(activeComicId);

  ee('nextbtn').disabled = (currDate >= maxDate || dayIndex >= maxIndex);
  ee('prevbtn').disabled = (currDate <= minDate);
  ee('latestbtn').disabled = (currDate >= maxDate || dayIndex >= maxIndex);

  bookmark = dayIndex;
  setCookie('bookmark', bookmark, 365);
  window.history.replaceState(null, "", location.pathname); // clear url parameters
  // window.history.replaceState({}, "", "/?comic=" + bookmark); // change address url w/o reloading
  ee('jumpdate').value = toInputDate(date);
}


// --- Manage Transcripts --- //
async function loadTranscript(dayIndex) {
  try {
    const response = await fetch(`./transcript/${dayIndex}.txt`);

    if (!response.ok) {
        throw new Error(`Failed to load ${dayIndex}.txt`);
    }

    const transcript = await response.text();

    if (activeComicId == dayIndex) { // makes sure user hasn't switched tabs
      ee("transcriptdiv").innerText = transcript;
    }
  } catch {
    if (activeComicId === dayIndex) {
      ee("transcriptdiv").innerText = "";
    }
  }
}
// --- Manage Buttons --- //
function doNext() {
  if (currDate < maxDate) {
    currDate.setDate(currDate.getDate() + 1);
    displayComicAtDate(currDate);
  }
}
function doPrev() {
  if (currDate > minDate) {
    currDate.setDate(currDate.getDate() - 1);
    displayComicAtDate(currDate);
  }
}
function doLatest() {
  var maxIndexDate = addDays(minDate, maxIndex);
  // set at maxIndex or maxDate, depending on if we've gone past maxIndex
  if (maxDate <= maxIndexDate) currDate.setTime(maxDate.getTime());
  else currDate.setTime(maxIndexDate.getTime());
  displayComicAtDate(currDate);
}
// formats as yyyy-mm-dd in local time, which date inputs require
function toInputDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
function doJump() {
  const input = ee('jumpdate');
  if (!input.value || !input.checkValidity()) return; // empty, incomplete, or OOB
  const [year, month, day] = input.value.split('-').map(Number);
  currDate.setTime(new Date(year, month - 1, day).getTime());
  displayComicAtDate(currDate);
}

// --- Set Max Date --- //
const maxDateIndex = Math.round((maxDate - minDate) / msPerDay); // how many comics the current day covers
if (maxDateIndex >= maxIndex) { // comics have ended--set maxDate to last comic
  maxDate.setTime(addDays(minDate, maxIndex).getTime());
}
ee('jumpdate').min = toInputDate(minDate);
ee('jumpdate').max = toInputDate(maxDate);
ee('jumpdate').addEventListener('change', doJump);
// other browsers open the picker natively on click; desktop Firefox only does from its calendar icon
if (CSS.supports('-moz-appearance', 'none') && matchMedia('(pointer: fine)').matches) {
  ee('jumpdate').addEventListener('click', () => ee('jumpdate').showPicker());
}

// --- Load Bookmarked Comic --- //
var loadedBookmark = getCookie('bookmark');
if (loadedBookmark != '') bookmark = parseInt(loadedBookmark);
// get comic parameter if exists; else, load bookmark
const comicParameter = new URLSearchParams(window.location.search).get('comic');
const requestedComic = comicParameter === null ? NaN : Number(comicParameter);
const comicToLoad = Number.isInteger(requestedComic) && requestedComic >= 0 && requestedComic <= maxIndex
  ? requestedComic
  : bookmark;
currDate.setTime(addDays(minDate, comicToLoad).getTime());

displayComicAtDate(currDate);
