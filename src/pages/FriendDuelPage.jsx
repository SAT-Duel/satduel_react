import React, {useEffect, useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Alert, Button, Card, Input, PageContainer, Select} from '../components/ui';
import {useAuth} from '../context/AuthContext';
import api from '../components/api';
import SEO from '../components/SEO';
import RenderWithMath from '../components/RenderWithMath';
import PracticeQuestionCard from '../components/practice/PracticeQuestionCard';

const endpoint = '/api/friend-duels/';
const choiceLetters = 'ABCD';
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const duelPath = (code) => `/friend-duel#${code}`;
const errorText = (error) => error.response?.data?.error || 'Something went wrong. Please try again.';
const inviteText = (code) => new URL(duelPath(code), window.location.origin).href;

function readableDate(date) {
    return new Date(date).toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'});
}

export function FriendDuelCard({onAvailable}) {
    const [settings, setSettings] = useState(null);
    const [subject, setSubject] = useState('mixed');
    const [difficulty, setDifficulty] = useState('any');
    const [count, setCount] = useState(5);
    const [created, setCreated] = useState(null);
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let current = true;
        // Keep the card off deployments that do not yet have the matching API.
        api.get(endpoint).then(({data}) => {
            if (current && Array.isArray(data.sections) && Array.isArray(data.duels)) {
                setSettings(data);
                onAvailable(true);
            }
        }).catch(() => {});
        return () => { current = false; };
    }, [onAvailable]);

    if (!settings) return null;
    const {cap, sections, duels} = settings;
    const label = (code) => sections.find((section) => section.code === code)?.name || 'Mixed';

    const createDuel = async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setNotice('');
        try {
            const {data} = await api.post(endpoint, {subject, difficulty, count});
            setCreated(data);
            setSettings((previous) => ({...previous, duels: [data, ...previous.duels].slice(0, 12)}));
        } catch (error) {
            setNotice(errorText(error));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card id="friend-duels" className="sat-arena-card scroll-mt-20 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
                <h2 className="m-0 text-xl font-bold text-slate-900">Play a Friend Later</h2>
                <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-bold text-primary-700">New</span>
            </div>
            <p className="mt-2 text-sm text-slate-600">
                Send a private link and play the same questions on your own time. Your friend can join without an account.
                Invites last 48 hours. No Elo changes.
            </p>
            <form onSubmit={createDuel} className="mt-4 grid gap-3 sm:grid-cols-3">
                <label className="text-sm font-semibold text-slate-700">Question type
                    <Select className="mt-1" value={subject} onChange={(e) => setSubject(e.target.value)}>
                        <option value="mixed">Mixed</option>
                        {sections.map((section) => <option key={section.code} value={section.code}>{section.name}</option>)}
                    </Select>
                </label>
                <label className="text-sm font-semibold text-slate-700">Difficulty
                    <Select className="mt-1" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                        <option value="any">Any</option>
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                    </Select>
                </label>
                <label className="text-sm font-semibold text-slate-700">Questions
                    <Select className="mt-1" value={count} onChange={(e) => setCount(Number(e.target.value))}>
                        {Array.from({length: cap}, (_, index) =>
                            <option key={index + 1} value={index + 1}>{index + 1}</option>)}
                    </Select>
                </label>
                <p className="m-0 text-xs text-slate-500 sm:col-span-3">
                    {cap === 15 ? 'Premium: up to 15 questions.' : 'Free: up to 5 questions. Premium: up to 15.'}
                </p>
                <div className="sm:col-span-3">
                    <Button type="submit" variant="secondary" loading={busy}>Create invite link</Button>
                </div>
            </form>
            {notice && <div className="mt-3"><Alert type="error">{notice}</Alert></div>}
            {created && <div className="mt-4 rounded-xl border border-slate-200 p-3">
                <InviteLink code={created.code}/>
                <Button to={duelPath(created.code)} className="mt-3">Play my round</Button>
            </div>}
            {duels.length > 0 && <div className="mt-5 space-y-2">
                <h3 className="m-0 text-sm font-bold text-slate-700">Your friend duels</h3>
                {duels.map((duel) => <div key={duel.code} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 py-2">
                    <span className="text-sm text-slate-600">{label(duel.subject)} · {duel.answered}/{duel.count} answered
                        {duel.state === 'expired' ? ' · Expired' : ''}
                    </span>
                    {duel.state !== 'expired' && <Button to={duelPath(duel.code)} variant="ghost" size="sm">
                        {duel.state === 'complete' ? 'See results' : 'Open challenge'}
                    </Button>}
                </div>)}
            </div>}
        </Card>
    );
}

function InviteLink({code}) {
    const [notice, setNotice] = useState('');
    const url = inviteText(code);
    return <div>
        <label className="block text-sm font-semibold text-slate-700">Private invite link
            <Input className="mt-1" readOnly value={url} onFocus={(event) => event.target.select()}/>
        </label>
        <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={async () => {
                try {
                    await navigator.clipboard.writeText(url);
                    setNotice('Link copied.');
                } catch {
                    setNotice('Select the link above to copy it.');
                }
            }}>Copy link</Button>
            <span role="status" className="text-sm text-slate-600">{notice}</span>
        </div>
    </div>;
}

export default function FriendDuelPage() {
    const {hash} = useLocation();
    const code = hash.slice(1);
    return <FriendDuelRound key={code} code={code}/>;
}

function FriendDuelRound({code}) {
    const {loading} = useAuth();
    const [data, setData] = useState(null);
    const [selected, setSelected] = useState(null);
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);
    const storageKey = `satduel.friend-duel.${code}`;

    useEffect(() => {
        if (loading || !UUID.test(code)) return;
        let current = true;
        let guestKey = null;
        try { guestKey = localStorage.getItem(storageKey); } catch { /* Read-only storage still allows invite preview. */ }
        api.post(`${endpoint}${code}/`, {action: 'state', guest_key: guestKey || undefined})
            .then(({data: state}) => { if (current) setData(state); })
            .catch((error) => { if (current) setNotice(errorText(error)); });
        return () => { current = false; };
    }, [code, loading, storageKey]);

    const act = async (action, fields = {}) => {
        if (busy) return;
        setBusy(true);
        setNotice('');
        try {
            let guestKey = null;
            try {
                guestKey = localStorage.getItem(storageKey);
                if (action === 'join' && !guestKey) {
                    guestKey = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
                        byte.toString(16).padStart(2, '0')).join('');
                    localStorage.setItem(storageKey, guestKey);
                }
            } catch {
                if (action === 'join') {
                    setNotice('Allow browser storage to join and return to this challenge.');
                    return;
                }
            }
            const {data: state} = await api.post(`${endpoint}${code}/`, {
                action, ...fields, guest_key: guestKey || undefined,
            });
            setData(state);
            setSelected(null);
        } catch (error) {
            if (error.response?.status === 410) setData(null);
            setNotice(errorText(error));
        } finally {
            setBusy(false);
        }
    };

    return <PageContainer className="max-w-3xl py-10">
        <SEO title="Play a Friend Later" path="/friend-duel" noindex/>
        <h1 className="text-3xl font-bold text-slate-900">Play a Friend Later</h1>
        <p className="mt-2 text-slate-600">Same questions. Play when you’re ready. No Elo at stake.</p>
        {!UUID.test(code) && <Alert type="error">This invite link is incomplete.</Alert>}
        {notice && <Alert type="error">{notice}</Alert>}
        {UUID.test(code) && !data && !notice && <p role="status">Loading challenge…</p>}
        {data?.role === 'invite' && <Card className="mt-5 p-5">
            <p>{data.count} questions · Available until {readableDate(data.expires_at)}</p>
            <p>Keep this link and use this browser to come back for your results.</p>
            <Button onClick={() => act('join')} loading={busy}>Join and play</Button>
        </Card>}
        {data?.role === 'host' && data.state === 'open' && <Card className="my-5 p-4">
            <InviteLink code={code}/>
            <p className="mb-0 mt-2 text-xs text-slate-600">Available until {readableDate(data.expires_at)}.</p>
        </Card>}
        {data?.question && <PracticeQuestionCard key={data.answered}
            question={{question: data.question.prompt, choices: data.question.choices, subject: data.question.subject}}
            questionNumber={data.answered + 1}
            totalQuestions={data.count}
            selectedChoice={selected}
            onSelectChoice={setSelected}
            onSubmit={() => {
                const choice = choiceLetters[data.question.choices.indexOf(selected)];
                if (choice) act('answer', {index: data.answered, choice});
            }}
            submitLabel="Lock in answer"
            checking={busy}
            allowSaving={false}
            allowReporting={false}
        />}
        {data && data.role !== 'invite' && data.state === 'open' && !data.question && <Card className="mt-5 p-5">
            <h2 className="text-xl font-bold">Your round is finished</h2>
            <p>Results and explanations unlock when your friend finishes. Come back to this link to check.</p>
            <Button variant="secondary" onClick={() => act('state')} loading={busy}>Check for results</Button>
        </Card>}
        {data?.state === 'complete' && <div className="mt-5">
            <h2 className="text-xl font-bold">{data.outcome === 'tie' ? 'It’s a tie' : data.outcome === 'win' ? 'You won' : 'Your friend won'}</h2>
            <p>You: {data.score}/{data.count} · Friend: {data.other_score}/{data.count}</p>
            <h3 className="mt-5 text-lg font-bold">Answer review</h3>
            {data.review.map((row, index) => <Card key={index} className="mb-3 p-4">
                <p className="font-bold">Question {index + 1}</p>
                <RenderWithMath text={row.prompt}/>
                <p className="mb-1 mt-3 font-semibold">Your answer: {row.selected} · Correct answer: {row.correct}</p>
                <RenderWithMath text={row.choices[choiceLetters.indexOf(row.correct)]}/>
                {row.explanation && <div className="mt-2"><RenderWithMath text={row.explanation}/></div>}
            </Card>)}
        </div>}
        <Button to={data?.role === 'host' ? '/match' : '/'} variant="ghost" className="mt-4">
            {data?.role === 'host' ? 'Back to Duel Arena' : 'SAT Duel home'}
        </Button>
    </PageContainer>;
}
