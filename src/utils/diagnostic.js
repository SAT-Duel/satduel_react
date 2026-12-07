// Try a spare domain only when an entire sampled domain has no questions.
// Request failures propagate so a connection problem isn't treated as an empty bank.
export async function collectDiagnosticQuestions(domains, count, fetchFromDomain) {
    const questions = (await Promise.all(domains.slice(0, count).map(fetchFromDomain))).filter(Boolean);

    for (const domain of domains.slice(count)) {
        if (questions.length === count) break;
        const question = await fetchFromDomain(domain);
        if (question) questions.push(question);
    }

    if (questions.length !== count) return [];
    return questions.sort((a, b) => Number(a.difficulty) - Number(b.difficulty));
}
