"""Step 10: Original CAT 2026 predicted question bank, organised SECTION -> TOPIC -> SUBTOPIC.

Counts per topic/subtopic follow results/blueprint_2026_matrix.csv (Predicted_Questions_int).
Every QA answer is computed in code; every DILR set is brute-force checked for a unique solution
and every DILR answer is derived from that solution. VARC answers were validated by
author review (no programmatic check is possible) - see reports.
Outputs: question_bank/cat2026_predicted_question_bank.{json,csv,xlsx,md}
"""
import itertools
import json
import math
import os
import sys
from fractions import Fraction as Fr
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))
import pandas as pd

from catlib import ROOT

OUT = ROOT / "question_bank"; OUT.mkdir(exist_ok=True)
BP = pd.read_csv(ROOT / "results" / "blueprint_2026_matrix.csv")
Q = []


def add(**kw):
    Q.append(kw)


def check(cond, msg):
    if not cond:
        raise AssertionError(msg)


# =====================================================================================
# QA (22) - answers computed
# =====================================================================================
# QA1 averages
old_sum = 12 * 40 - 2 * 25; new_sum = 13 * 46; a = Fr(new_sum - old_sum, 3)
add(id="QA-ARITH-AVG-01", section="QA", topic="Arithmetic", subtopic="Averages", code="ARITH_AVG", format="TITA", difficulty="Easy",
    question="The average of 12 numbers is 40. Two numbers whose average is 25 are removed and three new numbers are added. "
             "The average of the resulting set of numbers is 46. What is the average of the three numbers that were added?",
    options=[], answer=str(a),
    solution=f"Original sum = 12 x 40 = 480. After removing two numbers (sum 50) the sum is 430. The new set has 12 - 2 + 3 = 13 numbers "
             f"with sum 13 x 46 = 598. Sum of the three added numbers = 598 - 430 = 168, so their average = 168/3 = {a}.",
    archetype="Average shift after removal/addition (ARITH_A* cluster: 'average, numbers, removed')")
check(a == 56, "QA1")

# QA2 SI/CI
P = Fr(13310, 1) / Fr(1331, 1000); ci2 = P * (Fr(121, 100) - 1); r = ci2 / (P * 4) * 100
add(id="QA-ARITH-INT-01", section="QA", topic="Arithmetic", subtopic="Simple & Compound Interest", code="ARITH_INT", format="MCQ", difficulty="Medium",
    question="A sum of money invested at 10% per annum, compounded annually, amounts to Rs 13,310 in 3 years. If the same sum is invested at "
             "simple interest of r% per annum for 4 years, the interest earned equals the compound interest earned in the first 2 years of "
             "the earlier investment. The value of r is",
    options=["5", "5.25", "5.5", "4.75"], answer="5.25",
    solution=f"P x 1.1^3 = 13310 gives P = 10000. CI for 2 years = 10000(1.21 - 1) = 2100. Simple interest for 4 years = 10000 x r x 4/100 = 400r. "
             f"400r = 2100, so r = {float(r)}.",
    archetype="CI-SI equivalence")
check(r == Fr(21, 4), "QA2")

# QA3 mixtures
milk = 80 * Fr(4, 5) ** 2; milk = milk * Fr(3, 4) + 20; pct = milk / 80 * 100
add(id="QA-ARITH-MIX-01", section="QA", topic="Arithmetic", subtopic="Mixtures & Alligation", code="ARITH_MIX", format="TITA", difficulty="Hard",
    question="A container holds 80 litres of pure milk. 16 litres are drawn out and replaced with water, and this operation is repeated once more. "
             "Then 20 litres of the mixture are drawn out and replaced with pure milk. What is the percentage of milk, by volume, in the final mixture?",
    options=[], answer=str(int(pct)) if pct.denominator == 1 else str(float(pct)),
    solution="After two replacements milk = 80 x (1 - 16/80)^2 = 80 x 0.64 = 51.2 L. Drawing 20 L (one-fourth of 80 L) removes one-fourth of the milk: "
             "51.2 x 3/4 = 38.4 L remain. Adding 20 L milk gives 58.4 L milk in 80 L, i.e. 73%.",
    archetype="Successive replacement then reverse replacement")
check(pct == 73, "QA3")

# QA4 percentages
x = (1 / (Fr(6, 5) * Fr(3, 4)) - 1) * 100
add(id="QA-ARITH-PCT-01", section="QA", topic="Arithmetic", subtopic="Percentages", code="ARITH_PCT", format="MCQ", difficulty="Easy",
    question="The population of a town increased by 20% in one year and decreased by 25% in the next year. By what percentage, approximately, must it "
             "increase in the third year so that it returns to its original value?",
    options=["10%", "11.11%", "12.5%", "9.09%"], answer="11.11%",
    solution="After two years the population is 1.2 x 0.75 = 0.9 of the original. Required growth = 1/0.9 - 1 = 1/9 = 11.11%.",
    archetype="Successive percentage change")
check(abs(float(x) - 11.111) < 0.01, "QA4")

# QA5 profit & loss
d = 1 - Fr(1134, 1000) / (Fr(14, 10) * Fr(9, 10))
add(id="QA-ARITH-PL-01", section="QA", topic="Arithmetic", subtopic="Profit, Loss & Discount", code="ARITH_PL", format="MCQ", difficulty="Medium",
    question="A trader marks his goods 40% above cost price and allows two successive discounts, the first of 10% and the second of d%. If he still makes "
             "a profit of 13.4%, then d equals",
    options=["8", "10", "12", "15"], answer="10",
    solution="Selling price = 1.4 x 0.9 x (1 - d/100) x CP = 1.134 x CP, so 1 - d/100 = 1.134/1.26 = 0.9 and d = 10.",
    archetype="Markup with successive discounts")
check(d == Fr(1, 10), "QA5")

# QA6 ratio (ages)
k = Fr(72 - 56, 35 - 27); A, B = 5 * k + 4, 3 * k + 4
add(id="QA-ARITH-RATIO-01", section="QA", topic="Arithmetic", subtopic="Ratio, Proportion & Variation", code="ARITH_RATIO", format="MCQ", difficulty="Medium",
    question="Four years ago, the ages of A and B were in the ratio 5 : 3. Four years from now, their ages will be in the ratio 9 : 7. What is the sum of "
             "their present ages, in years?",
    options=["20", "24", "28", "32"], answer=str(A + B),
    solution="Let the ages four years ago be 5k and 3k. Eight years later: (5k+8)/(3k+8) = 9/7, so 35k + 56 = 27k + 72 and k = 2. Present ages are 14 and 10; sum = 24.",
    archetype="Ratio of ages at two time points")
check(A + B == 24, "QA6")

# QA7 TSD (boats)
# 24u+36d=6, 36u+24d=6.5 with u=1/(b-s), d=1/(b+s)
u, dd = Fr(1, 8), Fr(1, 12)
check(24 * u + 36 * dd == 6 and 36 * u + 24 * dd == Fr(13, 2), "QA7 eq")
b, s = (1 / u + 1 / dd) / 2, (1 / dd - 1 / u) / 2
add(id="QA-ARITH-TSD-01", section="QA", topic="Arithmetic", subtopic="Time, Speed & Distance", code="ARITH_TSD", format="MCQ", difficulty="Hard",
    question="A boat goes 24 km upstream and 36 km downstream in 6 hours. It goes 36 km upstream and 24 km downstream in 6.5 hours. The speed of the stream, "
             "in km/h, is",
    options=["1", "2", "2.5", "3"], answer=str(s),
    solution="Let u = 1/(upstream speed) and d = 1/(downstream speed). Then 24u + 36d = 6 and 36u + 24d = 6.5. Adding gives u + d = 12.5/60 = 5/24; subtracting "
             "gives u - d = 0.5/12 = 1/24. So u = 1/8 and d = 1/12, giving upstream 8 km/h and downstream 12 km/h. Stream = (12 - 8)/2 = 2 km/h.",
    archetype="Two-equation upstream/downstream system")
check(s == 2, "QA7")

# QA8 time & work
ra, rb, rc = Fr(1, 30), Fr(1, 20), Fr(1, 60)
check(ra + rb == Fr(1, 12) and rb + rc == Fr(1, 15) and ra + rc == Fr(1, 20), "QA8 rates")
done = 4 * (ra + rb + rc) + 2 * (rb + rc); days = (1 - done) / rc
add(id="QA-ARITH-TW-01", section="QA", topic="Arithmetic", subtopic="Time & Work / Pipes", code="ARITH_TW", format="TITA", difficulty="Hard",
    question="A and B together can finish a job in 12 days, B and C together in 15 days, and A and C together in 20 days. All three start together. A leaves "
             "after 4 days, and B leaves 2 days after A leaves. How many more days does C need, working alone, to finish the remaining job?",
    options=[], answer=str(days),
    solution="Adding the pair rates: 2(a+b+c) = 1/12 + 1/15 + 1/20 = 1/5, so a+b+c = 1/10. Hence a = 1/30, b = 1/20 and c = 1/60. Work done in the first 4 days "
             "= 4/10 = 0.4. In the next 2 days B and C do 2 x (1/15) = 2/15. Remaining = 1 - 2/5 - 2/15 = 7/15. C needs (7/15)/(1/60) = 28 days.",
    archetype="Pairwise-rate system with staggered exits")
check(days == 28, "QA8")

# QA9 functions
def f9(x): return Fr(-3 * x * x + 8 * x - 8, 3)
for xv in range(-5, 6):
    check(f9(xv) - 2 * f9(2 - xv) == xv * xv, "QA9 identity")
add(id="QA-ALG-FUNC-01", section="QA", topic="Algebra", subtopic="Functions & Graphs", code="ALG_FUNC", format="MCQ", difficulty="Hard",
    question="A function f satisfies f(x) - 2f(2 - x) = x^2 for all real x. The value of f(4) is",
    options=["-8", "8", "-16/3", "-4"], answer=str(f9(4)),
    solution="Replace x by 2 - x: f(2 - x) - 2f(x) = (2 - x)^2. Solving the two equations for f(x) gives f(x) = (-3x^2 + 8x - 8)/3. "
             "So f(4) = (-48 + 32 - 8)/3 = -8.",
    archetype="Functional equation with reflected argument")
check(f9(4) == -8, "QA9")

# QA10 inequalities (count integers)
cnt10 = sum(1 for xv in range(-50, 51) if abs(xv * xv - 9) + abs(xv - 3) <= 12)
sol10 = [xv for xv in range(-50, 51) if abs(xv * xv - 9) + abs(xv - 3) <= 12]
add(id="QA-ALG-INEQ-01", section="QA", topic="Algebra", subtopic="Inequalities, Modulus & Max-Min", code="ALG_INEQ", format="TITA", difficulty="Hard",
    question="How many integers x satisfy |x^2 - 9| + |x - 3| <= 12 ?",
    options=[], answer=str(cnt10),
    solution=f"For |x| >= 3 and x >= 3: x^2 - 9 + x - 3 <= 12 gives x^2 + x - 24 <= 0, so x <= 4.42; this gives x = 3, 4. For x <= -3: x^2 - 9 + 3 - x <= 12 "
             f"gives x^2 - x - 18 <= 0, so x >= -3.77; this gives x = -3. For -3 < x < 3: 9 - x^2 + 3 - x <= 12 gives x(x + 1) >= 0, so x <= -1 or x >= 0, "
             f"which allows every integer from -2 to 2. Integers: {sol10}, i.e. {cnt10}.",
    archetype="Piecewise modulus inequality - integer count")

# QA11 linear equations
n_, p_ = 30, 20
check(3 * p_ + 5 * n_ == 210 and 5 * p_ + 3 * n_ == 190, "QA11")
add(id="QA-ALG-LIN-01", section="QA", topic="Algebra", subtopic="Linear Equations", code="ALG_LIN", format="MCQ", difficulty="Easy",
    question="Three pens and five notebooks cost Rs 210, while five pens and three notebooks cost Rs 190. The cost of one notebook, in rupees, is",
    options=["25", "30", "35", "20"], answer="30",
    solution="Adding: 8(p + n) = 400, so p + n = 50. Subtracting: 2(n - p) = 20, so n - p = 10. Hence n = 30.",
    archetype="Symmetric 2x2 linear system")

# QA12 logarithms (easy)
add(id="QA-ALG-LOG-01", section="QA", topic="Algebra", subtopic="Logarithms, Exponents & Surds", code="ALG_LOG", format="MCQ", difficulty="Easy",
    question="If log_2 x + log_4 x + log_16 x = 21/4, then log_x 512 equals",
    options=["2", "3", "9/2", "4"], answer="3",
    solution="log_4 x = (1/2)log_2 x and log_16 x = (1/4)log_2 x. So (7/4)log_2 x = 21/4 and log_2 x = 3, i.e. x = 8. Then log_8 512 = 3.",
    archetype="Change of base, single variable")
check(math.isclose(math.log(512, 8), 3), "QA12")

# QA13 exponents
roots = [2, -1]
for xv in roots:
    check(abs(2 ** (2 * xv + 1) - 9 * 2 ** xv + 4) < 1e-12, "QA13")
add(id="QA-ALG-LOG-02", section="QA", topic="Algebra", subtopic="Logarithms, Exponents & Surds", code="ALG_LOG", format="TITA", difficulty="Medium",
    question="What is the sum of the squares of all real values of x that satisfy 2^(2x+1) - 9(2^x) + 4 = 0 ?",
    options=[], answer=str(sum(v * v for v in roots)),
    solution="Let t = 2^x > 0. Then 2t^2 - 9t + 4 = 0, so (2t - 1)(t - 4) = 0 and t = 1/2 or t = 4. That gives x = -1 or x = 2. Sum of squares = 1 + 4 = 5.",
    archetype="Exponential equation reducible to quadratic")

# QA14 progressions
dd14 = Fr(61 - 31, 10); a14 = (31 - 9 * dd14) / 2; t25 = a14 + 24 * dd14
check(5 * (2 * a14 + 9 * dd14) == 155 and 10 * (2 * a14 + 19 * dd14) == 610, "QA14")
add(id="QA-ALG-PROG-01", section="QA", topic="Algebra", subtopic="Progressions & Series", code="ALG_PROG", format="TITA", difficulty="Medium",
    question="In an arithmetic progression, the sum of the first 10 terms is 155 and the sum of the next 10 terms is 455. What is the 25th term?",
    options=[], answer=str(t25),
    solution="S10 = 5(2a + 9d) = 155 gives 2a + 9d = 31. S20 = 610 = 10(2a + 19d) gives 2a + 19d = 61. So d = 3 and a = 2, and T25 = 2 + 24 x 3 = 74.",
    archetype="AP from block sums")
check(t25 == 74, "QA14")

# QA15 quadratics (integer roots)
ks = sorted({p + q for p in range(1, 200) for q in range(1, 200) if p * q == 2 * (p + q)})
add(id="QA-ALG-QUAD-01", section="QA", topic="Algebra", subtopic="Quadratics & Polynomials", code="ALG_QUAD", format="MCQ", difficulty="Medium",
    question="For how many integer values of k does the equation x^2 - kx + 2k = 0 have both of its roots as positive integers?",
    options=["1", "2", "3", "4"], answer=str(len(ks)),
    solution=f"Let the roots be p and q. Then p + q = k and pq = 2k = 2(p + q), so (p - 2)(q - 2) = 4. With p and q positive this gives (3, 6), (4, 4) and (6, 3), "
             f"so k is {ks} - {len(ks)} values.",
    archetype="Vieta + factorisation trick")
check(len(ks) == 2, "QA15")

# QA16 quadratics (symmetric)
al = 3 + math.sqrt(5); be = 3 - math.sqrt(5)
val16 = math.sqrt(al / be) + math.sqrt(be / al)
add(id="QA-ALG-QUAD-02", section="QA", topic="Algebra", subtopic="Quadratics & Polynomials", code="ALG_QUAD", format="MCQ", difficulty="Hard",
    question="If a and b are the roots of x^2 - 6x + 4 = 0, then sqrt(a/b) + sqrt(b/a) equals",
    options=["3", "sqrt(7)", "2sqrt(2)", "4"], answer="3",
    solution="Both roots are positive (sum 6, product 4). sqrt(a/b) + sqrt(b/a) = (a + b)/sqrt(ab) = 6/2 = 3.",
    archetype="Symmetric function of roots")
check(abs(val16 - 3) < 1e-12, "QA16")

# QA17 circles
OP2 = 6 ** 2 + 4 ** 2; half = math.sqrt(100 - OP2)
add(id="QA-GEOM-CIRC-01", section="QA", topic="Geometry & Mensuration", subtopic="Circles", code="GEOM_CIRC", format="MCQ", difficulty="Hard",
    question="AB is a chord of length 16 cm in a circle of radius 10 cm. P is a point on AB such that AP = 4 cm. The length, in cm, of the shortest chord "
             "of the circle that passes through P is",
    options=["8sqrt(3)", "12", "4sqrt(13)", "10sqrt(2)"], answer="8sqrt(3)",
    solution="The distance from the centre O to AB is sqrt(100 - 64) = 6. P is 4 cm from the midpoint of AB, so OP^2 = 36 + 16 = 52. The shortest chord through P "
             "is perpendicular to OP, with half-length sqrt(100 - 52) = sqrt(48) = 4sqrt(3). Length = 8sqrt(3). "
             "(Check: power of P = PA x PB = 4 x 12 = 48.)",
    archetype="Chord through interior point / power of a point")
check(abs(2 * half - 8 * math.sqrt(3)) < 1e-12 and abs(half ** 2 - 4 * 12) < 1e-9, "QA17")

# QA18 polygons
h = math.sqrt(10 ** 2 - 6 ** 2); area18 = (10 + 22) / 2 * h
add(id="QA-GEOM-POLY-01", section="QA", topic="Geometry & Mensuration", subtopic="Quadrilaterals & Polygons", code="GEOM_POLY", format="MCQ", difficulty="Easy",
    question="An isosceles trapezium has parallel sides of 10 cm and 22 cm, and each non-parallel side is 10 cm. Its area, in sq cm, is",
    options=["112", "128", "136", "160"], answer=str(int(area18)),
    solution="The overhang on each side is (22 - 10)/2 = 6, so the height = sqrt(100 - 36) = 8. Area = (10 + 22)/2 x 8 = 128.",
    archetype="Isosceles trapezium height via Pythagoras")
check(area18 == 128, "QA18")

# QA19 triangles
a_, b_, c_ = 13, 14, 15; s_ = (a_ + b_ + c_) / 2; Ar = math.sqrt(s_ * (s_ - a_) * (s_ - b_) * (s_ - c_)); r_ = Ar / s_; R_ = a_ * b_ * c_ / (4 * Ar)
OI = math.sqrt(R_ * (R_ - 2 * r_))
add(id="QA-GEOM-TRI-01", section="QA", topic="Geometry & Mensuration", subtopic="Triangles", code="GEOM_TRI", format="MCQ", difficulty="Hard",
    question="A triangle has sides 13 cm, 14 cm and 15 cm. The distance, in cm, between its incentre and its circumcentre is",
    options=["sqrt(65)/8", "1", "9/8", "sqrt(73)/8"], answer="sqrt(65)/8",
    solution="s = 21 and area = sqrt(21 x 8 x 7 x 6) = 84. So r = 84/21 = 4 and R = (13 x 14 x 15)/(4 x 84) = 65/8. By Euler's formula, OI^2 = R(R - 2r) "
             "= (65/8)(1/8) = 65/64, so OI = sqrt(65)/8.",
    archetype="13-14-15 triangle + Euler OI")
check(abs(OI - math.sqrt(65) / 8) < 1e-12, "QA19")

# QA20 digits
c20 = [t for t in itertools.combinations(range(1, 10), 4) if sum(t) == 20]
add(id="QA-NUM-DIGIT-01", section="QA", topic="Number Systems", subtopic="Digits & Number Formation", code="NUM_DIGIT", format="TITA", difficulty="Hard",
    question="How many four-digit numbers have their digits strictly increasing from left to right and the sum of their digits equal to 20?",
    options=[], answer=str(len(c20)),
    solution=f"Strictly increasing digits correspond one-to-one to 4-element subsets of {{1,...,9}} (0 cannot appear, since it could only be the leading digit). "
             f"Counting subsets with sum 20 gives {len(c20)}: " + ", ".join("".join(map(str, t)) for t in c20) + ".",
    archetype="Increasing-digit numbers as subsets")

# QA21 factors
n21 = 7200; sq = sum(1 for dv in range(1, n21 + 1) if n21 % dv == 0 and int(math.isqrt(dv)) ** 2 == dv)
add(id="QA-NUM-FACT-01", section="QA", topic="Number Systems", subtopic="Factors, Divisibility & HCF-LCM", code="NUM_FACT", format="MCQ", difficulty="Medium",
    question="How many factors of 7200 are perfect squares (count 1 as a perfect square)?",
    options=["8", "10", "12", "18"], answer=str(sq),
    solution="7200 = 2^5 x 3^2 x 5^2. A square factor needs even exponents: 3 choices (0, 2, 4) for 2, 2 choices for 3 and 2 choices for 5, giving 3 x 2 x 2 = 12.",
    archetype="Square divisors from prime factorisation")
check(sq == 12, "QA21")

# QA22 P&C
c22 = sum(1 for t in itertools.product(range(1, 5), repeat=4) if sum(t) == 10)
add(id="QA-MOD-PNC-01", section="QA", topic="Modern Maths", subtopic="Permutations & Combinations", code="MOD_PNC", format="TITA", difficulty="Hard",
    question="In how many ways can 10 identical chocolates be distributed among 4 children so that each child gets at least 1 and no child gets more than 4?",
    options=[], answer=str(c22),
    solution="Give each child 1 first, leaving 6 to distribute with each child receiving at most 3 more. Solutions of y1+y2+y3+y4 = 6 without the cap: C(9,3) = 84. "
             "Subtract cases where some yi >= 4: 4 x C(5,3) = 40. Two children cannot both exceed 3, so the answer is 84 - 40 = 44.",
    archetype="Bounded distribution via inclusion-exclusion")
check(c22 == 44 and math.comb(9, 3) - 4 * math.comb(5, 3) == 44, "QA22")

# =====================================================================================
# DILR (22) - five sets, each brute-force verified
# =====================================================================================
def set_add(set_id, arch_ctx, context, items):
    for i, it in enumerate(items, 1):
        add(id=f"DILR-{set_id}-Q{i}", section="DILR", set_id=set_id, set_context=context, set_architecture=arch_ctx, **it)


# ---- Set 1: TABLE_DI (missing data recovered from clues) ----
r24 = {"A": 120, "B": 80, "C": 150, "D": 60, "E": 90}            # Rs lakh
units = {"A": (40, 45), "B": (20, 25), "C": (50, 50), "D": (30, 30), "E": (36, 40)}  # '000 units, 2024 / 2025
GROWTH = [-10, 0, 10, 20, 25]


def s1_solutions(use_clue3=True, use_clue4=True):
    out = []
    for perm in itertools.permutations(GROWTH):
        gr = dict(zip("ABCDE", perm)); rv = {k: Fr(r24[k] * (100 + gr[k]), 100) for k in gr}
        if sum(rv.values()) != 535: continue                                                      # clue 2
        if use_clue3 and max(rv, key=rv.get) == max(r24, key=r24.get): continue                    # clue 3
        if use_clue4 and not gr["D"] < gr["B"]: continue                                           # clue 4
        out.append((gr, rv))
    return out


check(len(s1_solutions(False, False)) == 5, "S1 five candidates from the total")
s1 = s1_solutions(); check(len(s1) == 1, f"S1 uniqueness {len(s1)}")
gr1, rv1 = s1[0]
s1_no4 = s1_solutions(True, False); check(len(s1_no4) == 2, "S1 Q4 premise")
price = {k: (Fr(r24[k] * 100, units[k][0]), rv1[k] * 100 / units[k][1]) for k in r24}   # Rs per unit
n_up = sum(1 for a, b in price.values() if b > a)
varies = {name: len({f(sol) for sol in s1_no4}) > 1 for name, f in [
    ("C25", lambda s: s[1]["C"]), ("zero", lambda s: [k for k in s[0] if s[0][k] == 0][0]),
    ("Bg", lambda s: s[0]["B"]), ("fell", lambda s: [k for k in s[0] if s[0][k] < 0][0])]}
check(varies == {"C25": False, "zero": False, "Bg": True, "fell": False}, f"S1 Q4 options {varies}")
grow25 = [k for k in gr1 if gr1[k] == 25][0]
ctx1 = ("A company sells five products, A to E. The table below gives each product's revenue in 2024 and the number of units it sold in 2024 and "
        "2025. The 2025 revenues are not given.\n\n"
        "| Product | Revenue 2024 (Rs lakh) | Units sold 2024 ('000) | Units sold 2025 ('000) |\n|---|---:|---:|---:|\n" +
        "\n".join(f"| {k} | {r24[k]} | {units[k][0]} | {units[k][1]} |" for k in r24) +
        "\n\nThe following is also known:\n"
        "1. From 2024 to 2025, the revenues of the five products changed by -10%, 0%, 10%, 20% and 25%, in some order, each product having a different percentage change.\n"
        "2. The total revenue of the five products in 2025 was Rs 535 lakh.\n"
        "3. The product with the highest revenue in 2024 did not have the highest revenue in 2025.\n"
        "4. D's revenue grew by a smaller percentage than B's.\n\n"
        "Average selling price per unit = revenue / units sold (1 lakh = 1,00,000).")
s1_work = ("The 2024 total is 500, so the five changes must add up to +35 lakh. Only five assignments of the percentages do this. "
           "Clue 3 says C (the 2024 leader) is not the 2025 leader, which removes the three in which C stays on top, leaving "
           "(A, B, C, D, E) = (+20%, +25%, -10%, +10%, 0%) and (+25%, +10%, -10%, +20%, 0%). Clue 4 keeps only the first. "
           "2025 revenues (Rs lakh): " + ", ".join(f"{k} {float(v):g}" for k, v in rv1.items()) + ".")
set_add("S1", "TABLE_DI", ctx1, [
    dict(topic="Data Interpretation", subtopic="DI - Tables", code="TABLE_DI", format="MCQ", difficulty="Medium",
         question="Which product's revenue grew by 25% from 2024 to 2025?",
         options=["A", "B", "D", "E"], answer=grow25, solution=s1_work + f" The 25% growth is {grow25}'s.",
         archetype="Missing-data table: recover the hidden assignment from total and ordering clues"),
    dict(topic="Data Interpretation", subtopic="DI - Tables", code="TABLE_DI", format="TITA", difficulty="Medium",
         question="What was C's revenue in 2025, in Rs lakh?",
         options=[], answer=f"{float(rv1['C']):g}", solution=s1_work + f" C fell 10%: 150 x 0.9 = {float(rv1['C']):g}.",
         archetype="Missing-data table: value after deduction"),
    dict(topic="Data Interpretation", subtopic="DI - Tables", code="TABLE_DI", format="TITA", difficulty="Hard",
         question="For how many of the five products did the average selling price per unit increase from 2024 to 2025?",
         options=[], answer=str(n_up),
         solution=s1_work + " Average price (Rs per unit) = revenue in lakh x 100 / units in '000: " +
                  "; ".join(f"{k}: {float(a):g} -> {float(b):g}" for k, (a, b) in price.items()) + f". It rose for {n_up} products.",
         archetype="Two-layer DI: derived ratio from deduced values"),
    dict(topic="Data Interpretation", subtopic="DI - Tables", code="TABLE_DI", format="MCQ", difficulty="Hard",
         question="If clue 4 were not given, which one of the following could NOT be determined uniquely?",
         options=["C's revenue in 2025", "The product whose revenue did not change", "The percentage growth in B's revenue",
                  "The product whose revenue fell"], answer="The percentage growth in B's revenue",
         solution="Without clue 4, clues 1-3 leave two assignments: (A, B, C, D, E) = (+20%, +25%, -10%, +10%, 0%) and (+25%, +10%, -10%, +20%, 0%). "
                  "In both, C falls 10% (to 135) and E is unchanged, but B grows 25% in one and 10% in the other.",
         archetype="Sufficiency: which quantity depends on a removed clue"),
])

# ---- Set 2: CHART_DI + CASELET_DI ----
apps = {"P": (480, 320), "Q": (600, 200), "R": (360, 440), "S": (540, 260)}  # MBA, MSc
rates = [Fr(1, 10), Fr(1, 8), Fr(3, 20), Fr(1, 5)]
sols = []
for perm in itertools.permutations(rates):
    rt = dict(zip("PQRS", perm)); adm = {c: apps[c][0] * rt[c] for c in "PQRS"}
    if any(v.denominator != 1 for v in adm.values()): continue
    if not all(adm["Q"] > adm[c] for c in "PRS"): continue
    if not rt["R"] > rt["P"]: continue
    if not adm["S"] < adm["P"]: continue
    if not adm["R"] > adm["P"]: continue
    sols.append((rt, adm))
check(len(sols) == 1, f"S2 uniqueness {len(sols)}")
rt, adm = sols[0]
msc_share = {c: apps[c][1] / sum(apps[c]) for c in apps}
ctx2 = ("A bar chart (reproduced as data below) shows the number of applications received in 2025 by four colleges P, Q, R and S for their MBA and MSc programmes.\n\n"
        "| College | MBA applications | MSc applications |\n|---|---:|---:|\n" + "\n".join(f"| {c} | {m} | {s} |" for c, (m, s) in apps.items()) +
        "\n\nAdditional information about admissions:\n"
        "1. The four colleges admitted 10%, 12.5%, 15% and 20% of their MBA applicants, not necessarily in that order, each college having a different rate.\n"
        "2. The number of MBA students admitted by each college was a whole number.\n"
        "3. Q admitted more MBA students than each of the other three colleges.\n"
        "4. R's MBA admission rate was higher than P's.\n"
        "5. S admitted fewer MBA students than P.\n"
        "6. R admitted more MBA students than P.")
fewest = min(adm, key=adm.get)
# Clue 7: MSc admission rate = half the college's MBA rate (all MSc admits must be whole numbers).
msc_adm = {c: apps[c][1] * rt[c] / 2 for c in apps}
check(all(v.denominator == 1 for v in msc_adm.values()), "S2 MSc admits integral")
overall = {c: (adm[c] + msc_adm[c]) / sum(apps[c]) for c in apps}
best_overall = max(overall, key=overall.get)
check(sorted(overall.values())[-1] > sorted(overall.values())[-2], "S2 unique best overall")
n_without6 = 0
for perm in itertools.permutations(rates):
    r_ = dict(zip("PQRS", perm)); a_ = {c: apps[c][0] * r_[c] for c in "PQRS"}
    if any(v.denominator != 1 for v in a_.values()): continue
    if all(a_["Q"] > a_[c] for c in "PRS") and r_["R"] > r_["P"] and a_["S"] < a_["P"]: n_without6 += 1
check(n_without6 == 3, f"S2 without clue 6: {n_without6}")
ctx2 += "\n7. Each college's MSc admission rate was exactly half of its MBA admission rate."
s2_work = ("S cannot have 12.5% (540 x 0.125 = 67.5 is not a whole number). Conditions 2-5 leave three assignments: (P 12.5, Q 15, R 20, S 10), "
           "(P 12.5, Q 20, R 15, S 10) and (P 15, Q 12.5, R 20, S 10); condition 6 keeps only the first. MBA admits: " +
           ", ".join(f"{c} {int(v)}" for c, v in adm.items()) + ".")
set_add("S2", "CHART_DI", ctx2, [
    dict(topic="Data Interpretation", subtopic="DI - Charts/Graphs", code="CHART_DI", format="TITA", difficulty="Medium",
         question="How many MSc students did R admit?",
         options=[], answer=str(int(msc_adm["R"])),
         solution=s2_work + f" R's MBA rate is 20%, so its MSc rate is 10%: 440 x 0.10 = {int(msc_adm['R'])}.",
         archetype="Chart data combined with a deduced rate"),
    dict(topic="Data Interpretation", subtopic="DI - Charts/Graphs", code="CHART_DI", format="MCQ", difficulty="Hard",
         question="Taking both programmes together, which college admitted the highest percentage of all the applications it received?",
         options=["P", "Q", "R", "S"], answer=best_overall,
         solution=s2_work + " MSc admits (half the MBA rate): " + ", ".join(f"{c} {int(v)}" for c, v in msc_adm.items()) +
                  ". Overall admission rate = (MBA + MSc admits) / all applications: " +
                  ", ".join(f"{c} {int(adm[c] + msc_adm[c])}/{sum(apps[c])} = {100 * float(overall[c]):.2f}%" for c in apps) + f". Highest: {best_overall}.",
         archetype="Combined ratio across chart categories after deduction"),
    dict(topic="Data Interpretation", subtopic="DI - Charts/Graphs", code="CHART_DI", format="TITA", difficulty="Hard",
         question="If condition 6 were not given, how many different assignments of MBA admission rates to the four colleges would be possible?",
         options=[], answer=str(n_without6),
         solution="Of the 24 ways to assign the four rates, whole-number admits rule out every assignment giving S 12.5%. Checking conditions 3-5 on the rest leaves "
                  "exactly three: (P 12.5, Q 15, R 20, S 10), (P 12.5, Q 20, R 15, S 10) and (P 15, Q 12.5, R 20, S 10).",
         archetype="Sufficiency: count of cases when a clue is removed"),
    dict(topic="Data Interpretation", subtopic="DI - Charts/Graphs", code="CHART_DI", format="MCQ", difficulty="Medium",
         question="What was R's MBA admission rate?",
         options=["10%", "12.5%", "15%", "20%"], answer=f"{float(rt['R']) * 100:g}%",
         solution="S cannot have 12.5% (540 x 0.125 = 67.5 is not a whole number). Conditions 2-5 leave three assignments: (P 12.5, Q 15, R 20, S 10), "
                  "(P 12.5, Q 20, R 15, S 10) and (P 15, Q 12.5, R 20, S 10). Condition 6 (R admits more than P) rules out the last two (54 < 60 and 72 = 72). "
                  "Unique assignment: " + ", ".join(f"{c} {float(v) * 100:g}% ({adm[c]})" for c, v in rt.items()) + ".",
         archetype="Rate assignment by elimination"),
    dict(topic="Data Interpretation", subtopic="DI - Charts/Graphs", code="CHART_DI", format="TITA", difficulty="Hard",
         question="What was the total number of MBA students admitted by the four colleges together?",
         options=[], answer=str(int(sum(adm.values()))),
         solution="From the unique assignment: " + ", ".join(f"{c} = {int(v)}" for c, v in adm.items()) + f"; total = {int(sum(adm.values()))}.",
         archetype="Aggregate after deduction"),
    dict(topic="Data Interpretation", subtopic="DI - Charts/Graphs", code="CHART_DI", format="MCQ", difficulty="Medium",
         question="Which college admitted the fewest MBA students?",
         options=["P", "Q", "R", "S"], answer=fewest,
         solution="Admits: " + ", ".join(f"{c} = {int(v)}" for c, v in adm.items()) + f". Fewest: {fewest}.",
         archetype="Extremum after deduction"),
])

# ---- Set 3: DISTRIBUTION + SCHEDULING + ARRANGE ----
PPL = ['Asha', 'Bilal', 'Chen', 'Dev', 'Esha']; DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']


def solve3(drop_chen_day=False, drop_chen_not_mon=False):
    out = []
    for day in itertools.permutations(range(5)):
        for aud in itertools.permutations('PQRST'):
            dmap = dict(zip(PPL, day)); amap = dict(zip(PPL, aud)); who = {v: k for k, v in amap.items()}
            if dmap['Esha'] != 2: continue
            if dmap[who['R']] != dmap['Bilal'] + 1: continue
            if not drop_chen_day and dmap['Chen'] not in (0, 4): continue
            if amap['Chen'] in ('P', 'R'): continue
            if abs(dmap[who['P']] - dmap[who['T']]) != 3: continue
            if dmap['Dev'] < dmap['Asha']: continue
            if amap['Esha'] in ('S', 'Q'): continue
            if dmap[who['Q']] != 0: continue
            if amap['Asha'] == 'T': continue
            if not drop_chen_not_mon and dmap['Chen'] == 0: continue
            out.append((dmap, amap))
    return out


s3 = solve3(); check(len(s3) == 1, f"S3 unique {len(s3)}")
dmap, amap = s3[0]
thu = [p for p in PPL if dmap[p] == 3][0]
n_alt = len(solve3(drop_chen_day=True))
mid = [p for p in PPL if dmap[p] == 2][0]
ctx3 = ("Five analysts - Asha, Bilal, Chen, Dev and Esha - each conducted exactly one of five audits P, Q, R, S and T in a week. Each audit took one full day, "
        "and the five audits were conducted on the five weekdays, Monday to Friday, one audit per day. The following is known:\n"
        "1. Esha's audit was on Wednesday.\n2. Audit R was conducted on the day immediately after Bilal's audit.\n"
        "3. Chen's audit was on either Monday or Friday.\n4. Chen conducted neither P nor R.\n5. Audits P and T were conducted exactly three days apart.\n"
        "6. Dev's audit was on a later day than Asha's.\n7. Esha conducted neither S nor Q.\n8. Audit Q was conducted on Monday.\n"
        "9. Asha did not conduct T.\n10. Chen's audit was not on Monday.")
set_add("S3", "DISTRIBUTION", ctx3, [
    dict(topic="Logical Reasoning", subtopic="LR - Distribution/Matching", code="DISTRIBUTION", format="MCQ", difficulty="Medium",
         question="Which audit did Esha conduct?", options=["P", "R", "S", "T"], answer=amap['Esha'],
         solution="From 10 and 3, Chen is on Friday, so Q (Monday) is not Chen's. P and T are 3 apart: (Mon, Thu) is impossible since Q is on Monday, so {P, T} are on "
                  "Tuesday and Friday. R then falls on Wednesday or Thursday; with Bilal the day before R, and Esha on Wednesday, Bilal is on Tuesday and R on Wednesday, "
                  "so Esha conducts R. The unique full solution: " + "; ".join(f"{p}: {DAYS[dmap[p]]} ({amap[p]})" for p in PPL) + ".",
         archetype="Two-attribute matching with adjacency"),
    dict(topic="Logical Reasoning", subtopic="LR - Distribution/Matching", code="DISTRIBUTION", format="MCQ", difficulty="Medium",
         question="Who conducted audit T?", options=["Bilal", "Chen", "Dev", "Asha"], answer=[p for p in PPL if amap[p] == 'T'][0],
         solution="Tuesday and Friday hold P and T, and Bilal is on Tuesday. Chen (Friday) cannot do P (condition 4), so Chen does T and Bilal does P.",
         archetype="Matching"),
    dict(topic="Logical Reasoning", subtopic="LR - Distribution/Matching", code="DISTRIBUTION", format="TITA", difficulty="Easy",
         question="How many days after Bilal's audit was Chen's audit conducted?", options=[], answer=str(dmap['Chen'] - dmap['Bilal']),
         solution="Bilal is on Tuesday and Chen on Friday: 3 days.", archetype="Positional difference"),
    dict(topic="Logical Reasoning", subtopic="LR - Distribution/Matching", code="DISTRIBUTION", format="TITA", difficulty="Hard",
         question="If condition 3 were removed (all other conditions, including 10, remaining), how many different complete schedules (analyst, day, audit) would be possible?",
         options=[], answer=str(n_alt),
         solution=f"Exhaustive enumeration of all 5! x 5! day-audit assignments under the remaining conditions gives {n_alt} valid schedule(s).",
         archetype="Robustness / count of schedules after relaxing a constraint"),
    dict(topic="Logical Reasoning", subtopic="LR - Distribution/Matching", code="DISTRIBUTION", format="MCQ", difficulty="Easy",
         question="Arranged in order of their audit days from Monday to Friday, who is in the middle position, and who is immediately after them?",
         options=[f"{mid} and {thu}", f"Bilal and {mid}", f"{thu} and Chen", f"Asha and Bilal"], answer=f"{mid} and {thu}",
         solution="Order: " + " - ".join(sorted(PPL, key=lambda p: dmap[p])) + f". The middle (Wednesday) is {mid}, followed by {thu} (Thursday).",
         archetype="Linear order read-off"),
])

# ---- Set 4: NUMBER_PUZZLE + LOGICAL_DEDUCTION ----
def grids(extra):
    out = []
    for gr in itertools.permutations(range(1, 10)):
        if [sum(gr[0:3]), sum(gr[3:6]), sum(gr[6:9])] != [12, 15, 18]: continue
        if [sum(gr[0::3]), sum(gr[1::3]), sum(gr[2::3])] != [11, 15, 19]: continue
        if extra(gr): out.append(gr)
    return out


base4 = grids(lambda gr: True)
full4 = grids(lambda gr: gr[0] == 1 and gr[8] == 9 and gr[4] % 2 == 0 and gr[4] > 5); check(len(full4) == 1, "S4 unique")
G = full4[0]
relaxed = grids(lambda gr: gr[0] == 1 and gr[4] % 2 == 0 and gr[4] > 5)
cand_statements = {
    "The number 5 is not in the middle row.": lambda gr: 5 not in gr[3:6],
    "The number 7 is not in the top row.": lambda gr: 7 not in gr[0:3],
    "The number 1 is in the top row.": lambda gr: 1 in gr[0:3],
    "The centre cell contains an even number.": lambda gr: gr[4] % 2 == 0,
}
must = [k for k, f in cand_statements.items() if all(f(gr) for gr in base4)]
check(len(must) == 1, f"S4 must-be-true options {must}")
ctx4 = ("The digits 1 to 9 are placed in a 3 x 3 grid, each digit used exactly once. The sums of the top, middle and bottom rows are 12, 15 and 18 respectively. "
        "The sums of the left, middle and right columns are 11, 15 and 19 respectively. In addition:\n"
        "(i) the top-left cell contains 1;\n(ii) the bottom-right cell contains 9;\n(iii) the centre cell contains an even number greater than 5.")
set_add("S4", "NUMBER_PUZZLE", ctx4, [
    dict(topic="Logical Reasoning", subtopic="LR - Number Puzzles/Grids", code="NUMBER_PUZZLE", format="TITA", difficulty="Medium",
         question="What number is in the centre cell?", options=[], answer=str(G[4]),
         solution=f"Enumerating all arrangements that meet the row and column sums gives {len(base4)} grids. Imposing (i)-(iii) leaves exactly one: "
                  f"{G[0:3]} / {G[3:6]} / {G[6:9]}. Centre = {G[4]}.",
         archetype="Magic-sum grid with partial clues"),
    dict(topic="Logical Reasoning", subtopic="LR - Number Puzzles/Grids", code="NUMBER_PUZZLE", format="TITA", difficulty="Medium",
         question="What is the sum of the numbers in the four corner cells?", options=[], answer=str(G[0] + G[2] + G[6] + G[8]),
         solution=f"Corners: {G[0]}, {G[2]}, {G[6]}, {G[8]}; sum = {G[0] + G[2] + G[6] + G[8]}.", archetype="Grid read-off"),
    dict(topic="Logical Reasoning", subtopic="LR - Number Puzzles/Grids", code="NUMBER_PUZZLE", format="MCQ", difficulty="Hard",
         question="If clue (ii) were removed, how many different grids would satisfy all the remaining conditions?",
         options=["1", "2", "3", "4"], answer=str(len(relaxed)),
         solution=f"With only the sums, (i) and (iii), the valid grids are: " + "; ".join(f"{x[0:3]}/{x[3:6]}/{x[6:9]}" for x in relaxed) + f" - {len(relaxed)} grids.",
         archetype="Constraint relaxation count"),
    dict(topic="Logical Reasoning", subtopic="LR - Number Puzzles/Grids", code="NUMBER_PUZZLE", format="MCQ", difficulty="Hard",
         question="Considering ONLY the row and column sums (ignore clues (i)-(iii)), which of the following statements MUST be true?",
         options=list(cand_statements.keys()), answer=must[0],
         solution=f"Over all {len(base4)} grids meeting the sums, only the stated option holds in every case; each of the other statements fails in at least one grid "
                  "(e.g. 5 appears in the middle row of (3,1,8)/(6,5,4)/(2,9,7); the centre is odd in (1,3,8)/(6,7,2)/(4,5,9); 1 is in the bottom row in (3,4,5)/(7,2,6)/(1,9,8)). Why 7 can never be in the top row: the top row sums to 12, "
                  "so 7 would need a pair summing to 5 from {1,4} or {2,3}; checking each case against the column sums 11, 15, 19 leaves no valid completion (confirmed exhaustively).",
         archetype="Necessity over all solutions"),
])

# ---- Set 5: GAMES_TOURN (one round-robin league; every question uses the same results table) ----
T5 = "PQRST"; PAIRS5 = list(itertools.combinations(range(5), 2)); TARGET5 = (10, 7, 5, 4, 1)


def s5_points(res):
    p = [0] * 5
    for (x_, y_), r_ in zip(PAIRS5, res):
        if r_ == "W": p[x_] += 3
        elif r_ == "L": p[y_] += 3
        else: p[x_] += 1; p[y_] += 1
    return tuple(p)


def s5_draws_of(res, team):
    i = T5.index(team)
    return [T5[y_ if x_ == i else x_] for (x_, y_), r_ in zip(PAIRS5, res) if r_ == "D" and i in (x_, y_)]


def s5_solutions(use_clue2=True, use_clue3=True):
    out = []
    for res in itertools.product("WDL", repeat=10):
        if s5_points(res) != TARGET5: continue
        if use_clue2 and not (s5_draws_of(res, "T") and s5_draws_of(res, "T")[0] in "PQ"): continue   # T's point came vs a top-two team
        if use_clue3 and not (len(s5_draws_of(res, "P")) == 1 and s5_draws_of(res, "P")[0] != "T"): continue
        out.append(res)
    return out


check(len(s5_solutions(False, False)) == 6, "S5 six tables from points alone")
s5 = s5_solutions(); check(len(s5) == 1, f"S5 uniqueness {len(s5)}")
s5_no3 = s5_solutions(True, False); check(len(s5_no3) == 2, f"S5 without clue 3: {len(s5_no3)}")
R5 = {(T5[x_], T5[y_]): r_ for (x_, y_), r_ in zip(PAIRS5, s5[0])}


def s5_result(a, b):
    r_ = R5[(a, b)]
    return "The match was drawn" if r_ == "D" else (f"{a} won" if r_ == "W" else f"{b} won")


r_lost_to = [o for o in "PQST" if (("R", o) in R5 and R5[("R", o)] == "L") or ((o, "R") in R5 and R5[(o, "R")] == "W")]
check(len(r_lost_to) == 1, "S5 R lost exactly one match")
table5 = "; ".join(f"{a}-{b}: {s5_result(a, b).replace('The match was drawn', 'draw')}" for a, b in R5)
ctx5 = ("Five teams - P, Q, R, S and T - played a league in which each team played every other team exactly once. A win earned 3 points, a draw 1 point "
        "and a loss 0 points. The final points were: P 10, Q 7, R 5, S 4 and T 1.\n\nThe following is also known:\n"
        "1. No two teams finished with the same number of points (as listed above).\n"
        "2. T's only point came from a draw against one of the top two teams.\n"
        "3. P drew exactly one of its matches, and that draw was not against T.")
s5_work = ("Ten matches were played; 30 points would be awarded with no draws, and the teams have 27, so exactly 3 matches were drawn. "
           "The points alone allow six result tables. Clue 2 leaves the two in which T drew with P or with Q; clue 3 rules out the P-T draw. "
           "Unique table: " + table5 + ".")
set_add("S5", "GAMES_TOURN", ctx5, [
    dict(topic="Logical Reasoning", subtopic="LR - Games & Tournaments", code="GAMES_TOURN", format="MCQ", difficulty="Medium",
         question="Against which team did R lose?", options=["P", "Q", "S", "T"], answer=r_lost_to[0],
         solution=s5_work + f" R drew with P and S, beat T and lost to {r_lost_to[0]} (5 = 1 + 0 + 1 + 3).",
         archetype="Points-table reconstruction"),
    dict(topic="Logical Reasoning", subtopic="LR - Games & Tournaments", code="GAMES_TOURN", format="MCQ", difficulty="Hard",
         question="What was the result of the match between R and S?",
         options=["R won", "S won", "The match was drawn", "Cannot be determined"], answer=s5_result("R", "S"),
         solution=s5_work + f" R vs S: {s5_result('R', 'S').lower()}.",
         archetype="Points-table reconstruction: a specific result"),
    dict(topic="Logical Reasoning", subtopic="LR - Games & Tournaments", code="GAMES_TOURN", format="TITA", difficulty="Hard",
         question="If clue 3 were not given, how many different result tables would satisfy all the other information?",
         options=[], answer=str(len(s5_no3)),
         solution="Of the six tables allowed by the points, clue 2 keeps only those in which T's draw was against P or Q. There are exactly "
                  f"{len(s5_no3)} such tables (T drew with P in one and with Q in the other).",
         archetype="Sufficiency: count of cases when a clue is removed"),
])

# VARC section, rationale attachment and output writers live in a companion file (same namespace)
exec(compile((Path(__file__).parent / "bank_part2_varc_and_output.py").read_text(encoding="utf-8"), "bank_part2_varc_and_output.py", "exec"))
