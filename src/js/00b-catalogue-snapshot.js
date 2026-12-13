/* A copy of the Reading Room's list, taken before another room empties BOOKS and fills it with its own items
   (01-music-data.js, 02-screen-data.js and 03-games-data.js do that when DIM is not "books"). The places that span every
   room (the Atrium, the Island, Threads, Exhibitions) read books from here. It must stay between 00-books-data.js and
   01-music-data.js in build.manifest; tests/places.spec.js checks it. REQ-109. */
const BOOKS_ALL=BOOKS.slice();
