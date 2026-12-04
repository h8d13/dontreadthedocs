// index only renders the newest notes: each click appends older ones
// from their month pages, so cards stay the markup cards.html made.
// months are the archive links, newest first.
const more = document.querySelector(".listing > .more");
const posts = document.querySelector(".listing > .posts");
const months = [...document.querySelectorAll(".months a")]
	.map((a) => a.getAttribute("href"));
const STEP = 5;
const href = (li) => li.querySelector("a").getAttribute("href");
const seen = new Set([...posts.children].map(href));
// note urls start with their month's: resume in the oldest month shown
let next = Math.max(0,
	months.findIndex((m) => href(posts.lastElementChild).startsWith(m)));

async function cards(url) {
	const r = await fetch(url);
	if (!r.ok)
		throw new Error(r.status);
	const doc = new DOMParser().parseFromString(await r.text(), "text/html");
	return [...doc.querySelectorAll(".listing > .posts > li")];
}

// whole months at a time, the one already half shown minus its seen.
// failed month: next stays put, so the click after retries it
more.addEventListener("click", async () => {
	more.disabled = true;
	try {
		let added = 0;
		while (next < months.length && added < STEP) {
			const fresh = (await cards(months[next]))
				.filter((li) => !seen.has(href(li)));
			next++;
			for (const li of fresh)
				seen.add(href(li));
			posts.append(...fresh);
			added += fresh.length;
		}
	} catch (e) {
		console.warn(months[next], e);
	}
	more.disabled = false;
	more.hidden = next >= months.length;
});

more.hidden = false;
