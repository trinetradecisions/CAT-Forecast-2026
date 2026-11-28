# Executed by 10_question_bank.py (shares its namespace: Q, add, check, BP, OUT, pd, json).
# VARC (24): 4 RC passages x 4 + 8 VA. Answers validated by author review.
RC = []
RC.append(dict(set_id="RC1", domain="Sociology & Anthropology", code_domain="SOC", passage=(
"Anthropologists have long insisted that the gift is never free. In the classic accounts, a present creates a debt that the receiver can discharge "
"only by giving back, and the cycle of giving, receiving and returning is what binds households, clans and even rival villages into a society. "
"The obligation is not written down anywhere; it is felt. To refuse a gift is to refuse a relationship, and to return it too quickly, with an exact "
"equivalent, is almost as insulting, because it announces that one wishes to be quit of the giver altogether.\n\n"
"What made these accounts so influential was their refusal to treat the gift as a sentimental exception to economic life. The ethnographers who described "
"ceremonial feasts, marriage payments and the hospitality owed to travellers were struck less by generosity than by precision. Everyone knew who had given "
"what, to whom, and on which occasion; the memory of a community was, in part, a ledger of open obligations. Yet the ledger was never meant to be closed, "
"and that was the point. A society in which every debt had been settled would be one in which no one owed anyone anything, and therefore one in which no "
"one had a reason to meet again.\n\n"
"Digital platforms appear, at first glance, to have dissolved this ancient grammar. A stranger answers a coding question on a forum, another uploads a "
"recipe, a third writes a detailed review of a hotel she will never visit again. None of them expects a return from the particular person who benefits, "
"and most will never learn who that person is. Economists have been tempted to call this pure altruism, or else to explain it away as a hunt for "
"reputation points. Both readings miss something. The contributor to an online commons is not giving to an individual; she is giving to a pool, and what "
"she receives in return is not an equivalent object but a standing within a community whose members recognise one another's contributions.\n\n"
"Seen this way, the platform has not abolished reciprocity but generalised it. The debt is owed not to the giver but to the system, and it is repaid by "
"giving onward to someone else. Contributors themselves rarely describe their motives in the vocabulary of either altruism or self-interest; asked why "
"they answer strangers' questions, they speak of once having been helped, of passing it on, of belonging to something. This is a very old pattern, older than markets: the circulation of valuables among island communities, in which no item "
"stayed long with any holder, worked on precisely this logic. What is new is the scale, and the fact that the circuit is now maintained by a company "
"that owns the pool. When the company changes its rules, monetises the contributions, or sells the archive, contributors often react with a fury that "
"seems disproportionate to any material loss. It is not disproportionate. What has been violated is the implicit understanding that the gift belonged "
"to the circle, not to the keeper of the circle.\n\n"
"The lesson is not that online sharing is naive. It is that every system of giving carries an unwritten constitution, and that those who host such systems "
"inherit obligations they did not sign."),
 questions=[
  dict(type="RC_MAIN_IDEA", difficulty="Medium", q="Which one of the following best expresses the main argument of the passage?",
       options=["Online sharing proves that pure altruism, long denied by anthropologists, actually exists.",
                "Digital platforms extend an old logic of generalised reciprocity, which creates obligations for the companies that host them.",
                "Contributors to online forums are primarily motivated by reputation points rather than generosity.",
                "Gift exchange in traditional societies was more binding than any modern form of exchange."], answer=2,
       sol="The passage rejects both the 'pure altruism' and 'reputation' readings (eliminating options 1 and 3) and argues that platforms 'generalised' reciprocity, "
           "ending with the obligations of hosts. Option 4 is a comparison the passage never makes."),
  dict(type="RC_INFERENCE", difficulty="Medium", q="Based on the passage, returning a gift 'too quickly, with an exact equivalent' is offensive because it",
       options=["suggests that the original gift was of low value.", "signals a desire to end the relationship the gift created.",
                "violates a written rule of exchange.", "turns a communal gift into private property."], answer=2,
       sol="The passage says such a return 'announces that one wishes to be quit of the giver altogether', i.e. to end the relationship. Option 3 contradicts 'not written down'."),
  dict(type="RC_PURPOSE_FUNCTION", difficulty="Hard", q="The author refers to the circulation of valuables among island communities in order to",
       options=["show that markets developed out of gift exchange.", "illustrate that giving onward to third parties is an established form of reciprocity.",
                "contrast traditional exchange with the commercial logic of platforms.", "argue that platforms should return contributions to their creators."], answer=2,
       sol="The example is introduced as 'a very old pattern' that 'worked on precisely this logic', supporting the claim that generalised (onward) reciprocity is not new."),
  dict(type="RC_EXCEPT_NOT", difficulty="Hard", q="All of the following can be inferred from the passage EXCEPT that",
       options=["contributors' anger at rule changes is about more than material loss.", "the obligations of a gift economy can exist without being formally stated.",
                "the scale of digital platforms makes their reciprocity fundamentally different in kind from traditional reciprocity.",
                "economists' explanations of online contribution are, in the author's view, incomplete."], answer=3,
       sol="The author says what is new is 'the scale' and the corporate keeper, but explicitly calls the pattern 'very old' - a difference of degree and custody, not of kind. "
           "Options 1, 2 and 4 are directly supported."),
 ]))
RC.append(dict(set_id="RC2", domain="Technology & AI", code_domain="TECH", passage=(
"When a machine-learning system denies a loan or flags a scan as suspicious, we are told that it ought to explain itself. The demand sounds unanswerable. "
"Yet the explanations that such systems can currently provide are of a peculiar kind. A model with millions of parameters does not reach its verdict by "
"following reasons; it computes. What engineers call an 'explanation' is usually a second, simpler model that approximates the first one in the "
"neighbourhood of a particular case, and reports which inputs, had they been different, would most have changed the output.\n\n"
"The demand itself has a respectable pedigree. In law and public administration, a decision that affects a person's life has long been expected to come "
"with reasons. A judge who gives reasons exposes them to appeal; an official who records reasons can later be held to them. The hope behind 'explainable' "
"artificial intelligence is that algorithms, which now make or shape many such decisions, can be brought within the same discipline.\n\n"
"Such post-hoc explanations are useful, but they invite a confusion. Because they are phrased in the language of reasons - 'the application was declined "
"chiefly because of a short credit history' - they persuade us that the system reasoned. Studies of users suggest that the presence of an explanation "
"raises trust in a system whether or not the explanation is accurate, and even when it is deliberately wrong. An explanation, in other words, can function "
"less as a window than as a sedative.\n\n"
"There is also a subtler difficulty. Because a local explanation describes the model's behaviour only in the vicinity of a single case, two applicants "
"with similar profiles may be given explanations that point to quite different factors, and one applicant who asks twice, after a trivial change to her "
"record, may be told a different story each time. None of this is dishonest; it reflects what an approximation is. But it means that an explanation "
"addressed to one person reveals little about how the system treats people in general.\n\n"
"This does not mean that the demand for explanation should be abandoned. It means that we should be clear about what we are asking for. In some settings, "
"what matters is contestability: a person refused a loan needs to know what she could change, and a counterfactual statement serves that purpose even if it "
"says nothing about the model's inner workings. In other settings, what matters is assurance that the system is not relying on forbidden grounds, such as "
"race or caste, perhaps through proxies like postcode. A local explanation of one decision cannot provide that assurance; only an audit of the system's "
"behaviour across many cases can.\n\n"
"The most valuable explanations, then, may be addressed not to the individual user but to institutions capable of scrutiny - regulators, courts, "
"independent testers. Individuals would still be owed reasons they can act upon, but the burden of accountability would rest where it can be carried. To demand that every algorithm explain itself to everyone may produce a great many reassuring sentences and very little accountability."),
 questions=[
  dict(type="RC_TONE_ATTITUDE", difficulty="Medium", q="The author's attitude towards post-hoc explanations of machine-learning decisions is best described as",
       options=["enthusiastic endorsement", "qualified appreciation coupled with caution", "outright rejection", "detached indifference"], answer=2,
       sol="They are called 'useful' but said to 'invite a confusion' and to act as a 'sedative'; the author keeps the demand but reframes it - qualified appreciation with caution."),
  dict(type="RC_DETAIL", difficulty="Easy", q="According to the passage, what an engineer typically offers as an 'explanation' is",
       options=["a step-by-step record of the reasons the model followed.", "a simpler model that approximates the original model around a specific case.",
                "a list of all the parameters used in training.", "a statistical audit of decisions across many cases."], answer=2,
       sol="Stated directly: 'a second, simpler model that approximates the first one in the neighbourhood of a particular case'."),
  dict(type="RC_STRENGTHEN_WEAKEN", difficulty="Hard",
       q="Which one of the following findings, if true, would most weaken the author's claim that explanations can function 'as a sedative'?",
       options=["Users given inaccurate explanations trusted the system less than users given no explanation.",
                "Users preferred explanations phrased in everyday language to technical ones.",
                "Regulators found local explanations useful for individual complaints.",
                "Most users did not read the explanations provided to them."], answer=1,
       sol="The 'sedative' claim rests on explanations raising trust regardless of accuracy. If inaccurate explanations lowered trust, users would be discriminating, "
           "which undercuts the claim. Options 2 and 3 are irrelevant; option 4 neither supports nor clearly weakens it."),
  dict(type="RC_INFERENCE", difficulty="Hard", q="It can be inferred that the author would consider an audit of a lending model across many applications necessary in order to",
       options=["tell a rejected applicant what she could change.", "establish that the model is not discriminating through proxy variables.",
                "make the model's reasoning intelligible to ordinary users.", "replace counterfactual explanations entirely."], answer=2,
       sol="The passage says assurance that a system is not relying on forbidden grounds 'perhaps through proxies like postcode' can come 'only' from an audit across many cases. "
           "Option 1 is served by counterfactuals, per the passage."),
 ]))
RC.append(dict(set_id="RC3", domain="Philosophy", code_domain="PHIL", passage=(
"Two drivers, equally tired and equally careless, take their eyes off a dark road for the same two seconds. One returns home without incident; the other "
"strikes a child who has run into the street. We blame the second driver far more severely than the first, and the law agrees. Yet the difference between "
"them lies entirely in something neither controlled. Philosophers call this the problem of moral luck, and it is less a curiosity than a crack running "
"through ordinary moral thinking.\n\n"
"Nor is the problem confined to the road. Two would-be assassins fire at the same target, and one bullet is deflected by a passing bird. A person who "
"would have served a cruel regime is spared the test because she happened to be born in another country, or a generation later. Even our characters are "
"shaped by temperament and upbringing that we did not choose. Once we notice luck in outcomes, in circumstances and in the very dispositions from which "
"we act, the region of pure control begins to shrink alarmingly.\n\n"
"The difficulty is that we hold two convictions that cannot both be fully honoured. The first is that people should be judged only for what is within their "
"control. The second is that what people actually bring about matters to how they should be judged. If we press the first conviction, we must say the two "
"drivers are equally culpable, and our sharper reaction to the second is mere sentiment. If we press the second, we accept that morality is hostage to fortune, "
"which seems to make a mockery of the idea of responsibility. Neither horn is comfortable, and most of us move between them without noticing, appealing "
"to control when we excuse ourselves and to outcomes when we judge others.\n\n"
"Some have tried to dissolve the problem by distinguishing blame from regret. The unlucky driver, on this view, is no more blameworthy than the lucky one, "
"but it is fitting for him to feel a distinctive anguish, an 'agent-regret' that a bystander could not feel, precisely because the harm flowed through his "
"agency. This preserves the control principle while explaining why the outcome seems to matter. But it purchases coherence at a price: it implies that the "
"law, in punishing results, is systematically confused. Defenders of the view sometimes reply that intentions are hard to prove while outcomes are "
"at least observable, so that punishing results is a practical compromise rather than a moral claim. The reply concedes more than it saves, for it "
"admits that legal practice, taken at face value, tracks something other than blameworthiness.\n\n"
"Perhaps the honest conclusion is that the concept of responsibility we have inherited was not designed for consistency. It grew to serve several purposes "
"at once - to guide conduct, to repair relationships, to answer the claims of victims - and these purposes pull in different directions. Each, taken "
"alone, is coherent enough; the trouble begins only when we expect them to agree. Luck becomes a "
"problem only when we demand that a single principle do all the work."),
 questions=[
  dict(type="RC_PURPOSE_FUNCTION", difficulty="Easy", q="The example of the two drivers is used primarily to",
       options=["argue that careless driving should be punished more severely.", "illustrate how outcomes beyond an agent's control influence moral judgement.",
                "show that the law is more consistent than philosophy.", "prove that agent-regret is a universal emotion."], answer=2,
       sol="The drivers differ 'entirely in something neither controlled', yet are judged differently - the definition of moral luck the passage introduces."),
  dict(type="RC_INFERENCE", difficulty="Medium", q="According to the 'agent-regret' view described in the passage, the unlucky driver",
       options=["is more blameworthy than the lucky driver.", "should feel no different from a bystander.",
                "is not more blameworthy, but may appropriately feel a particular anguish.", "should be punished more severely by the law."], answer=3,
       sol="The view says he is 'no more blameworthy' but it is 'fitting for him to feel a distinctive anguish'."),
  dict(type="RC_EXCEPT_NOT", difficulty="Hard", q="Which one of the following is NOT presented in the passage as a purpose served by the inherited concept of responsibility?",
       options=["guiding conduct", "repairing relationships", "answering the claims of victims", "deterring crime through exemplary punishment"], answer=4,
       sol="The final paragraph lists guiding conduct, repairing relationships and answering victims' claims. Deterrence is not mentioned."),
  dict(type="RC_MAIN_IDEA", difficulty="Hard", q="The author's own conclusion about moral luck is best captured by which statement?",
       options=["Moral luck shows that responsibility is an illusion.", "The control principle should be abandoned in favour of judging outcomes.",
                "The problem arises from expecting one principle to serve a concept built for several conflicting purposes.",
                "The agent-regret view fully resolves the problem."], answer=3,
       sol="'Luck becomes a problem only when we demand that a single principle do all the work' - the concept serves purposes that 'pull in different directions'. "
           "Option 4 is rejected ('purchases coherence at a price')."),
 ]))
RC.append(dict(set_id="RC4", domain="Arts, Literature & Culture", code_domain="ARTS", passage=(
"Every restoration of a painting is also an interpretation of it. When conservators remove centuries of darkened varnish from an old altarpiece, the colours "
"that emerge can be startlingly bright, and visitors sometimes complain that the work has been 'ruined'. The complaint is easy to dismiss as nostalgia for "
"grime. It is harder to dismiss once we notice that the painter, too, may have known that varnish would yellow, and may have chosen pigments with that "
"slow mellowing in mind. To clean a picture back to the moment it left the studio is to assume that this moment, and not some later one, is the work.\n\n"
"The history of taste makes the point vivid. Nineteenth-century collectors often preferred their old masters dark and golden, and dealers sometimes "
"applied tinted varnish to supply the mellow 'gallery tone' that buyers expected. A later generation, trained by photography and by brightly lit museums, "
"came to see the same tone as dirt. Each generation believed that it was simply seeing the painting as it really was.\n\n"
"Twentieth-century conservation tried to escape this dilemma through two rules: do only what can be undone, and make every intervention visible on close "
"inspection. Losses would be filled with fine hatching that blends at a distance but declares itself up close. The ideal was honesty - the restorer as a "
"scrupulous editor who never forges the author's hand. Conservation was to become a discipline of laboratory analysis rather than of connoisseurship, "
"and every treatment was to be recorded so that later conservators could see exactly what had been done and by whom. Yet reversibility is often more aspiration than fact; solvents that remove a later layer may "
"also disturb the original, and many treatments, once done, cannot be fully reversed.\n\n"
"A different approach, now gaining ground, treats an artwork less as a fixed object than as a history. On this view, the cracks, the old repairs, even the "
"discoloured varnish are part of what the work has become, and the conservator's task is to stabilise rather than to rejuvenate. Its defenders point out "
"that a work's later life - its travels, its damage, the devotion or neglect of its owners - is evidence that no historian would willingly destroy, and "
"that removing it erases a document as surely as burning a letter would. This position has its "
"own difficulties. Taken to its limit, it would forbid the removal of a crude nineteenth-century overpainting that conceals a figure the artist actually "
"painted, or the retention of an old repair that is slowly damaging the paint around it.\n\n"
"What both approaches share is the recognition that there is no neutral restoration. The choice is not between interfering and leaving alone, for leaving "
"alone is itself a decision with consequences. Every museum label that dates a painting to a single year quietly conceals this; the object on the wall "
"is the product of centuries of decisions, some recorded and many lost. The question is only which version of the work a culture decides to keep."),
 questions=[
  dict(type="RC_DETAIL", difficulty="Easy", q="According to the passage, the two rules of twentieth-century conservation were that interventions should be",
       options=["minimal and invisible", "reversible and detectable on close inspection", "historically accurate and permanent", "approved by curators and documented"], answer=2,
       sol="'Do only what can be undone, and make every intervention visible on close inspection.'"),
  dict(type="RC_INFERENCE", difficulty="Medium", q="The author mentions that a painter may have anticipated the yellowing of varnish in order to suggest that",
       options=["visitors who dislike cleaned paintings are simply nostalgic.", "the moment a painting left the studio may not be the only legitimate state of the work.",
                "varnish should never be removed from old paintings.", "painters of the past used inferior pigments."], answer=2,
       sol="The point leads to: cleaning back to the studio moment 'is to assume that this moment, and not some later one, is the work' - questioning that assumption. "
           "Option 3 overstates; the author does not prescribe."),
  dict(type="RC_STRENGTHEN_WEAKEN", difficulty="Hard",
       q="Which one of the following, if true, would most strengthen the author's claim that reversibility is 'often more aspiration than fact'?",
       options=["Modern solvents can dissolve later retouching without any contact with original paint layers.",
                "Analyses of previously restored paintings show that removing old fills frequently lifted fragments of original paint.",
                "Visitors cannot distinguish hatched fills from original paint at normal viewing distance.",
                "Most museums now require restorers to document every intervention."], answer=2,
       sol="Evidence that undoing treatments damages originals directly supports the claim. Option 1 weakens it; options 3 and 4 concern visibility and documentation."),
  dict(type="RC_EXCEPT_NOT", difficulty="Medium", q="All of the following are presented in the passage as difficulties or limitations EXCEPT",
       options=["that solvents may disturb original layers", "that stabilisation might protect a later overpainting that hides the artist's own work",
                "that hatched fills are visible on close inspection", "that some treatments cannot be fully reversed"], answer=3,
       sol="Visibility of hatched fills is presented as the intended virtue ('honesty') of the method, not a limitation. The other three are explicitly raised as problems."),
 ]))

for rc in RC:
    for i, qq in enumerate(rc["questions"], 1):
        add(id=f"VARC-{rc['set_id']}-Q{i}", section="VARC", topic="Reading Comprehension", subtopic=f"RC - {rc['domain']}", code=qq["type"],
            rc_domain=rc["code_domain"], set_id=rc["set_id"], set_context=rc["passage"], format="MCQ", difficulty=qq["difficulty"],
            question=qq["q"], options=qq["options"], answer=str(qq["answer"]), solution=qq["sol"],
            archetype=f"{qq['type']} on a {rc['domain']} argumentative passage")

PJ_INSTR = ("The four sentences (labelled 1, 2, 3 and 4) below, when properly sequenced, would yield a coherent paragraph. Decide on the proper sequencing "
            "of the order of the sentences and key in the sequence of the four numbers as your answer.\n")
SUM_INSTR = "The passage given below is followed by four alternate summaries. Choose the option that best captures the essence of the passage.\n"
OOS_INSTR = ("Five jumbled sentences (labelled 1, 2, 3, 4 and 5), related to a topic, are given below. Four of them can be put together to form a coherent "
             "paragraph. Identify the odd sentence out and key in the number of that sentence as your answer.\n")
SP_INSTR = ("There is a sentence that is missing in the paragraph below. Look at the paragraph and decide where (option 1, 2, 3 or 4) the following "
            "sentence would best fit.\n")
VA = [
 dict(code="VA_PARA_JUMBLE", subtopic="Para Jumbles", format="TITA", difficulty="Medium",
      question=PJ_INSTR +
      "1. Cities that once competed to attract factories now compete to attract the people who would rather work from anywhere.\n"
      "2. This loosening has been gradual, and it is forcing cities to rethink whom they try to attract.\n"
      "3. When workers no longer need to live near their employers, the old bargain between a city and its residents begins to loosen.\n"
      "4. Those people bring incomes but not offices, and their loyalty to a place lasts only as long as it remains pleasant to live in.",
      options=[], answer="3214",
      solution="3 states the general change (the bargain 'loosens'); 2 refers back to 'this loosening' and introduces whom cities try to attract; 1 answers that "
               "(people who work from anywhere); 4 elaborates on 'those people' from 1. The links 3->2 ('this loosening') and 1->4 ('those people') fix 3-2-1-4."),
 dict(code="VA_PARA_JUMBLE", subtopic="Para Jumbles", format="TITA", difficulty="Hard",
      question=PJ_INSTR +
      "1. Such a measure, however, says nothing about how long a translation can be trusted once the language itself has moved on.\n"
      "2. Translators of ancient texts are often judged by how faithfully they reproduce the meaning of the original.\n"
      "3. A version that was faithful in one century may mislead readers in the next, as familiar words quietly shift their sense.\n"
      "4. Every translation, in this sense, carries an expiry date that its author cannot see.",
      options=[], answer="2134",
      solution="2 introduces the standard of judgement; 1 qualifies 'such a measure'; 3 explains the problem of shifting language; 4 concludes 'in this sense'."),
 dict(code="VA_PARA_SUMMARY", subtopic="Para Summary", format="MCQ", difficulty="Medium",
      question=SUM_INSTR +
      "Seed banks are often described as insurance against catastrophe: if a crop is wiped out, its genetic material can be retrieved from cold storage. "
      "But a seed sealed in a vault is a snapshot, frozen at the moment of collection, while the pests, climates and soils it must eventually face keep "
      "changing. Varieties kept in farmers' fields, by contrast, continue to evolve alongside their environments. The vault preserves what a plant was; "
      "the field preserves what it is becoming.",
      options=["Seed banks are an expensive and unreliable way of protecting crops from catastrophe.",
               "Stored seeds preserve past genetic states, whereas field cultivation allows varieties to keep adapting; each conserves something different.",
               "Farmers are better than scientists at conserving crop diversity.",
               "Climate change has made seed banks obsolete."], answer="2",
      solution="The passage contrasts what vaults and fields preserve without rejecting either. Options 1, 3 and 4 introduce judgements (expense, superiority, "
               "obsolescence) the passage does not make."),
 dict(code="VA_PARA_SUMMARY", subtopic="Para Summary", format="MCQ", difficulty="Hard",
      question=SUM_INSTR +
      "Historians once treated maps as records of what explorers found. Increasingly, they read them as records of what their makers wanted to claim. "
      "A boundary drawn across a territory its cartographer had never seen was not a description but an assertion, and blank spaces were often less an "
      "admission of ignorance than an invitation to occupy. To read an old map well is therefore to ask not only what it shows but whom it served.",
      options=["Old maps were inaccurate because cartographers rarely visited the places they drew.",
               "Historians now read maps as instruments of claim and interest, not merely as neutral records of discovery.",
               "Blank spaces on maps reveal how little early explorers knew.",
               "Maps should no longer be used as historical sources."], answer="2",
      solution="The core shift is from 'records of what explorers found' to 'records of what their makers wanted to claim'. Option 3 contradicts the passage's "
               "reading of blank spaces; option 4 is never suggested."),
 dict(code="VA_ODD_ONE_OUT", subtopic="Odd Sentence Out", format="TITA", difficulty="Medium",
      question=OOS_INSTR +
      "1. Sleep researchers have found that memories are not simply stored during the night but actively reorganised.\n"
      "2. During deep sleep, the brain appears to replay the day's experiences, strengthening some connections and pruning others.\n"
      "3. Many people report vivid dreams after eating late at night, although the evidence for this link is weak.\n"
      "4. This selective consolidation may explain why we often understand a problem better after sleeping on it.\n"
      "5. Sleep, in other words, is less a pause in mental life than one of its busiest phases.",
      options=[], answer="3",
      solution="1-2-4-5 form a chain on memory consolidation during sleep. Sentence 3 shifts to diet and dreams, unrelated to consolidation."),
 dict(code="VA_ODD_ONE_OUT", subtopic="Odd Sentence Out", format="TITA", difficulty="Hard",
      question=OOS_INSTR +
      "1. The first public libraries were justified as engines of self-improvement for working people.\n"
      "2. Their founders imagined readers climbing, book by book, towards respectability.\n"
      "3. Readers, however, borrowed novels far more often than the improving works the founders had chosen.\n"
      "4. Library architecture of the period favoured grand reading rooms lit by high windows.\n"
      "5. The gap between what libraries were meant to do and what their users wanted has shaped debates about them ever since.",
      options=[], answer="4",
      solution="1-2-3-5 trace intended purpose versus actual use and its legacy. Sentence 4 on architecture is topically related but breaks the argument."),
 dict(code="VA_SENTENCE_PLACEMENT", subtopic="Sentence Placement", format="MCQ", difficulty="Medium",
      question=SP_INSTR +
      "Sentence: Yet the same feature that makes them convenient also makes them fragile.\n"
      "Paragraph: Global supply chains allow a phone to be designed in one country, assembled in a second and sold in a hundred others. ___(1)___ Each "
      "stage is placed wherever it can be done most cheaply, and inventories are kept to a minimum. ___(2)___ When a single factory or port shuts down, "
      "the absence of spare stock means that the disruption travels instantly along the chain. ___(3)___ Firms have therefore begun to pay for "
      "redundancy they once regarded as waste. ___(4)___",
      options=["Option 1", "Option 2", "Option 3", "Option 4"], answer="2",
      solution="The sentence pivots from efficiency (minimal inventories) to fragility, which the next sentence illustrates (a shutdown travels instantly). "
               "Blank 2 sits exactly at that pivot."),
 dict(code="VA_SENTENCE_PLACEMENT", subtopic="Sentence Placement", format="MCQ", difficulty="Hard",
      question=SP_INSTR +
      "Sentence: The reason, it turned out, had little to do with the birds themselves.\n"
      "Paragraph: For decades, ornithologists recorded a steady decline in the songbirds of a particular valley. ___(1)___ Populations elsewhere in the "
      "region remained stable, which puzzled researchers. ___(2)___ Careful surveys showed that farmers had replaced hedgerows with wire fences, removing "
      "the insects on which the birds' chicks depended. ___(3)___ Once some hedgerows were replanted, numbers began, slowly, to recover. ___(4)___",
      options=["Option 1", "Option 2", "Option 3", "Option 4"], answer="2",
      solution="The sentence answers the puzzle stated just before blank 2 and introduces the cause (habitat change, not bird biology) explained right after it."),
]
for i, v in enumerate(VA, 1):
    add(id=f"VARC-VA-{i:02d}", section="VARC", topic="Verbal Ability", archetype=f"{v['subtopic']} (CAT standard instruction format)", **v)

# ---------------- rationale, integrity checks, outputs ----------------
bp_sub = BP[BP.Level == "Subtopic"].set_index("Code")
for q in Q:
    c = q.get("code")
    if q["section"] == "VARC" and q["topic"] == "Reading Comprehension":
        q["prediction_rationale"] = ("RC is structurally fixed at 4 passages x 4 questions (every slot 2021-2025). Passage domains are the top-4 of the RC-domain "
                                     "forecast; RC question types follow modern-era frequencies (EXCEPT/NOT, detail, inference, purpose, main idea, tone, strengthen/weaken).")
        q["prediction_confidence"] = "High for RC count; Low for domain"
        continue
    r = bp_sub.loc[c]
    q["prediction_rationale"] = (f"Blueprint: expected {r.Expected_Questions:.2f} q in 2026 (integer allocation {int(r.Predicted_Questions_int)}), "
                                 f"P(appears in a given slot) = {r.P_appear_in_a_slot:.2f}; 2025 share {100 * r.Share_2025:.1f}%, 2021-25 share {100 * r.Share_2021_25:.1f}% of section/VA.")
    q["prediction_confidence"] = r.Confidence

# QA and VA follow the subtopic allocation exactly. DILR is checked at topic level (DI / LR): as in the exam, every question in a set
# shares one setting and one set type, so a set cannot be split across several subtopics just to match fractional forecasts.
cnt_bank = pd.Series([q["code"] for q in Q if q["section"] == "QA" or q["topic"] == "Verbal Ability"]).value_counts()
for c, r in bp_sub[bp_sub.Section != "DILR"].iterrows():
    check(cnt_bank.get(c, 0) == int(r.Predicted_Questions_int), f"count mismatch {c}: bank {cnt_bank.get(c, 0)} vs blueprint {r.Predicted_Questions_int}")
bp_top = BP[(BP.Level == "Topic") & (BP.Section == "DILR")]
for _, r in bp_top.iterrows():
    n_ = sum(1 for q in Q if q["section"] == "DILR" and q["topic"] == r.Topic)
    check(n_ == int(r.Predicted_Questions_int), f"DILR topic count {r.Topic}: {n_} vs {r.Predicted_Questions_int}")
for sid in {q["set_id"] for q in Q if q["section"] == "DILR"}:
    sq = [q for q in Q if q.get("set_id") == sid]
    check(3 <= len(sq) <= 6 and len({q["code"] for q in sq}) == 1, f"DILR set {sid}: size {len(sq)}, one type")
check(sum(q["section"] == "VARC" for q in Q) == 24 and sum(q["section"] == "DILR" for q in Q) == 22 and sum(q["section"] == "QA" for q in Q) == 22, "section sizes")
for q in Q:
    if q["format"] == "MCQ":
        check(len(q["options"]) == 4 and len(set(q["options"])) == 4, f"options {q['id']}")
        if q["section"] == "VARC":
            check(q["answer"] in list("1234"), f"answer index {q['id']}")
            q["answer"] = f"{q['answer']} ({q['options'][int(q['answer']) - 1]})"
        else:
            check(q["answer"] in q["options"], f"answer not in options {q['id']}: {q['answer']}")
            q["answer"] = f"{q['options'].index(q['answer']) + 1} ({q['answer']})"

(OUT / "cat2026_predicted_question_bank.json").write_text(json.dumps(Q, indent=1, ensure_ascii=False), encoding="utf-8")
flat = pd.DataFrame([{**q, "options": " || ".join(q["options"])} for q in Q])
cols = ["id", "section", "topic", "subtopic", "code", "rc_domain", "set_id", "format", "difficulty", "question", "options", "answer", "solution",
        "archetype", "prediction_rationale", "prediction_confidence", "set_architecture", "set_context"]
flat = flat[[c for c in cols if c in flat.columns]]
flat.to_csv(OUT / "cat2026_predicted_question_bank.csv", index=False, encoding="utf-8-sig")
flat.to_excel(OUT / "cat2026_predicted_question_bank.xlsx", index=False)

md = ["# CAT 2026 - Original Predicted Question Bank", "",
      "Organised SECTION -> TOPIC -> SUBTOPIC. Counts follow the base-case blueprint (results/blueprint_2026_matrix.csv). All questions are original; none is "
      "copied from a CAT paper. QA answers are computed in code and each DILR set is brute-force verified for a unique solution (scripts/10_question_bank.py). "
      "VARC keys were validated by author review only.", ""]
seen_ctx = set()
for sec in ["VARC", "DILR", "QA"]:
    md.append(f"## {sec}")
    sq = [q for q in Q if q["section"] == sec]
    for topic in dict.fromkeys(q["topic"] for q in sq):
        md.append(f"### {topic}")
        tq = [q for q in sq if q["topic"] == topic]
        for sub in dict.fromkeys(q["subtopic"] for q in tq):
            md.append(f"#### {sub}")
            for q in [q for q in tq if q["subtopic"] == sub]:
                if q.get("set_context") and q.get("set_id") not in seen_ctx:
                    seen_ctx.add(q["set_id"])
                    md += [f"**Set {q['set_id']} ({q.get('set_architecture', q.get('rc_domain', ''))})**", "", q["set_context"], ""]
                md += [f"**{q['id']}** - {q['format']} - difficulty: {q['difficulty']} - confidence: {q['prediction_confidence']}", "", q["question"], ""]
                if q["options"]:
                    md += [f"{i}. {o}" for i, o in enumerate(q["options"], 1)] + [""]
                md += [f"*Answer:* {q['answer']}", "", f"*Solution:* {q['solution']}", "", f"*Archetype:* {q['archetype']}", "",
                       f"*Prediction rationale:* {q['prediction_rationale']}", "", "---", ""]
(OUT / "cat2026_predicted_question_bank.md").write_text("\n".join(md), encoding="utf-8")
print("questions:", len(Q), "| by section:", flat.section.value_counts().to_dict(), "| TITA:", flat[flat.format == "TITA"].section.value_counts().to_dict())
print("difficulty:", flat.groupby(["section", "difficulty"]).size().to_dict())
