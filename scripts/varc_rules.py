"""Rule-based VARC question-type tagger (used for all eras; validated by hand on 2017+)."""
import re

VA_RULES = [
    ("VA_ODD_ONE_OUT", r"odd (sentence|one) out|does not fit|doesn.t fit|odd sentence|not belong|does not belong"),
    ("VA_PARA_SUMMARY", r"summar|captures (the|its) (essence|gist)|essence of the paragraph"),
    ("VA_SENTENCE_PLACEMENT", r"(given|following|additional) sentence.*(blank|fit|placed|inserted|slot)|where .* sentence .* (best )?fit|best place for|option (number )?that .*blank"),
    ("VA_PARA_JUMBLE", r"jumbled|properly sequenced|proper sequence|logical(ly)? (order|sequence)|coherent paragraph|correct order|sequence of (the )?sentences|logical order|arrange|form a coherent"),
    ("VA_PARA_COMPLETION", r"complete(s)? the paragraph|best completes|conclud(e|es) the paragraph|last sentence|paragraph completion"),
    ("VA_GRAMMAR_USAGE", r"grammatical|correct(ly)? (spelt|spelled|usage)|incorrect usage|error|expresses the idea most correctly|incorrect(ly)? used|appropriate (word|preposition)|fill (in )?the blank|blanks?"),
    ("VA_VOCAB", r"synonym|antonym|meaning (of|closest)|closest in meaning|opposite in meaning|analog|word pair|related pair"),
    ("VA_CRITICAL_REASONING", r"assumption|strengthen|weaken|inference|conclusion|argument|statement"),
]

RC_RULES = [
    ("RC_STRENGTHEN_WEAKEN", r"strengthen|weaken|undermine|would (most )?(challenge|contradict)|if true"),
    ("RC_TONE_ATTITUDE", r"\btone\b|attitude|author.*(feel|view|stance)|sarcastic|ironic|critical of"),
    ("RC_MAIN_IDEA", r"main (idea|point|argument|purpose|concern)|central (idea|theme|argument)|primary (purpose|concern)|best title|\btitle\b|best summar|\bgist\b|primarily (about|concerned)|passage is (mainly|primarily)"),
    ("RC_VOCAB_IN_CONTEXT", r"(word|phrase|term|expression) .*(means|meaning|suggests|refers|used in|in the context)|closest in meaning"),
    ("RC_PURPOSE_FUNCTION", r"in order to|purpose of|serves to|function of|author (uses|mentions|cites|refers)|why does the author|mention(s|ed|ing)? of|example of"),
    ("RC_APPLICATION_ANALOGY", r"analogous|similar to|most likely (agree|disagree)|would (the author )?(agree|disagree)|best illustrates|consistent with|in keeping with"),
    ("RC_INFERENCE", r"infer|impl(y|ies|ied)|suggest|conclude|deduce|assum|most likely|can be (concluded|said)|reasonably|it follows"),
    ("RC_DETAIL", r"according to|mention|stated|passage (says|states|tells)|\btrue\b|correct|following"),
]

EXCEPT_RE = re.compile(r"\bEXCEPT\b|\bNOT\b|\bLEAST\b|least likely|cannot be (inferred|concluded)|is not (true|supported|consistent)")


def is_rc(stem, in_set):
    """RC if part of a detected passage set, or if the (unsplit) stem carries a long passage."""
    s = stem or ""
    return bool(in_set) or len(s) > 1500


def tag_varc(stem, in_set):
    s = stem or ""
    rc = is_rc(s, in_set)
    if rc:
        q = s if in_set else s[-400:]  # stem sits at the end when the passage was not split off
        if EXCEPT_RE.search(q):
            return "RC_EXCEPT_NOT"
        for name, pat in RC_RULES:
            if re.search(pat, q, re.I | re.S):
                return name
        return "RC_OTHER"
    for name, pat in VA_RULES:
        if re.search(pat, s, re.I | re.S):
            return name
    return "VA_OTHER"
