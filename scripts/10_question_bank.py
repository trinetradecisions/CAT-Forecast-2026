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


# ---- Set 1: TABLE_DI ----
prods = {"Alpha": (1200, 250, 1100, 300), "Beta": (900, 400, 1000, 380), "Gamma": (1500, 180, 1350, 200),
         "Delta": (600, 520, 660, 500), "Eps": (2000, 90, 1800, 105)}  # units24, price24, units25, price25
rev24 = {k: u * p for k, (u, p, _, _) in prods.items()}; rev25 = {k: u * p for k, (_, _, u, p) in prods.items()}
g = {k: rev25[k] / rev24[k] - 1 for k in prods}
best = max(g, key=g.get)
tot25 = sum(rev25.values()) / 1000
cnt = sum(1 for k, (u1, p1, u2, p2) in prods.items() if u2 < u1 and rev25[k] > rev24[k])
share_delta = rev25["Delta"] / sum(rev25.values()) * 100
ctx1 = ("The table below gives, for five products of a company, the number of units sold and the average selling price per unit (in rupees) in 2024 and 2025.\n\n"
        "| Product | Units 2024 | Price 2024 | Units 2025 | Price 2025 |\n|---|---:|---:|---:|---:|\n" +
        "\n".join(f"| {k if k != 'Eps' else 'Epsilon'} | {u1} | {p1} | {u2} | {p2} |" for k, (u1, p1, u2, p2) in prods.items()) +
        "\n\nRevenue = units sold x price per unit.")
set_add("S1", "TABLE_DI", ctx1, [
    dict(topic="Data Interpretation", subtopic="DI - Tables", code="TABLE_DI", format="MCQ", difficulty="Easy",
         question="Which product recorded the highest percentage growth in revenue from 2024 to 2025?",
         options=["Alpha", "Beta", "Delta", "Epsilon"], answer="Epsilon" if best == "Eps" else best,
         solution="Revenue growth: " + "; ".join(f"{'Epsilon' if k == 'Eps' else k}: {100 * v:.1f}%" for k, v in g.items()) + f". Highest: {'Epsilon' if best == 'Eps' else best}.",
         archetype="Growth comparison from two-period table"),
    dict(topic="Data Interpretation", subtopic="DI - Tables", code="TABLE_DI", format="TITA", difficulty="Easy",
         question="What was the total revenue of the five products in 2025, in thousands of rupees?",
         options=[], answer=str(int(tot25)) if tot25 == int(tot25) else str(tot25),
         solution="2025 revenues (Rs '000): " + ", ".join(f"{'Epsilon' if k == 'Eps' else k}: {v / 1000:g}" for k, v in rev25.items()) + f". Total = {tot25:g}.",
         archetype="Aggregation"),
    dict(topic="Data Interpretation", subtopic="DI - Tables", code="TABLE_DI", format="TITA", difficulty="Medium",
         question="For how many products did revenue increase from 2024 to 2025 even though the number of units sold decreased?",
         options=[], answer=str(cnt),
         solution="Units fell for Alpha, Gamma and Epsilon. Their revenues ('000): " + ", ".join(f"{k if k != 'Eps' else 'Epsilon'} {rev24[k] / 1000:g} -> {rev25[k] / 1000:g}"
                  for k in ["Alpha", "Gamma", "Eps"]) + f". Revenue rose for Alpha and Epsilon only (Gamma is unchanged). Answer: {cnt}.",
         archetype="Conditional count - divergence between volume and value"),
    dict(topic="Data Interpretation", subtopic="DI - Tables", code="TABLE_DI", format="MCQ", difficulty="Medium",
         question="Delta's share of the company's total 2025 revenue (from these five products) is closest to",
         options=["18%", "20%", "22%", "24%"], answer=min(["18%", "20%", "22%", "24%"], key=lambda o: abs(float(o[:-1]) - share_delta)),
         solution=f"Delta 2025 revenue = 660 x 500 = 330,000; total = {tot25 * 1000:,.0f}; share = {share_delta:.2f}%.",
         archetype="Share of total"),
])
check(rev25["Gamma"] == rev24["Gamma"] and cnt == 2, "S1 count")
check(sorted(g.values())[-1] - sorted(g.values())[-2] > 0.01, "S1 unique max growth")
check(abs(share_delta - 22) < 0.5, "S1 share option clear")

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
        "\n\nAdditional information about MBA admissions:\n"
        "1. The four colleges admitted 10%, 12.5%, 15% and 20% of their MBA applicants, not necessarily in that order, each college having a different rate.\n"
        "2. The number of MBA students admitted by each college was a whole number.\n"
        "3. Q admitted more MBA students than each of the other three colleges.\n"
        "4. R's MBA admission rate was higher than P's.\n"
        "5. S admitted fewer MBA students than P.\n"
        "6. R admitted more MBA students than P.")
fewest = min(adm, key=adm.get)
set_add("S2", "CHART_DI+CASELET_DI", ctx2, [
    dict(topic="Data Interpretation", subtopic="DI - Charts/Graphs", code="CHART_DI", format="MCQ", difficulty="Easy",
         question="Which college received the highest proportion of its total applications for the MSc programme?",
         options=["P", "Q", "R", "S"], answer=max(msc_share, key=msc_share.get),
         solution="MSc share: " + ", ".join(f"{c}: {100 * v:.1f}%" for c, v in msc_share.items()) + ". R is highest (55%).",
         archetype="Proportion read-off from clustered bars"),
    dict(topic="Data Interpretation", subtopic="DI - Charts/Graphs", code="CHART_DI", format="TITA", difficulty="Easy",
         question="By how many did the total number of MBA applications across the four colleges exceed the total number of MSc applications?",
         options=[], answer=str(sum(v[0] for v in apps.values()) - sum(v[1] for v in apps.values())),
         solution=f"MBA total = 480 + 600 + 360 + 540 = {sum(v[0] for v in apps.values())}; MSc total = 320 + 200 + 440 + 260 = {sum(v[1] for v in apps.values())}. "
                  f"Difference = {sum(v[0] for v in apps.values()) - sum(v[1] for v in apps.values())}.",
         archetype="Difference of category totals"),
    dict(topic="Data Interpretation", subtopic="DI - Charts/Graphs", code="CHART_DI", format="MCQ", difficulty="Medium",
         question="For how many colleges is the number of MBA applications more than 1.5 times the number of MSc applications?",
         options=["0", "1", "2", "3"], answer=str(sum(1 for m, s in apps.values() if m > 1.5 * s)),
         solution="Ratios MBA/MSc: P 1.5 (not more than 1.5), Q 3.0, R 0.82, S 2.08. Only Q and S qualify, so the answer is 2.",
         archetype="Threshold count on ratio"),
    dict(topic="Data Interpretation", subtopic="DI - Caselets", code="CASELET_DI", format="MCQ", difficulty="Medium",
         question="What was R's MBA admission rate?",
         options=["10%", "12.5%", "15%", "20%"], answer=f"{float(rt['R']) * 100:g}%",
         solution="S cannot have 12.5% (540 x 0.125 = 67.5 is not a whole number). Conditions 2-5 leave three assignments: (P 12.5, Q 15, R 20, S 10), "
                  "(P 12.5, Q 20, R 15, S 10) and (P 15, Q 12.5, R 20, S 10). Condition 6 (R admits more than P) rules out the last two (54 < 60 and 72 = 72). "
                  "Unique assignment: " + ", ".join(f"{c} {float(v) * 100:g}% ({adm[c]})" for c, v in rt.items()) + ".",
         archetype="Rate assignment by elimination"),
    dict(topic="Data Interpretation", subtopic="DI - Caselets", code="CASELET_DI", format="TITA", difficulty="Hard",
         question="What was the total number of MBA students admitted by the four colleges together?",
         options=[], answer=str(int(sum(adm.values()))),
         solution="From the unique assignment: " + ", ".join(f"{c} = {int(v)}" for c, v in adm.items()) + f"; total = {int(sum(adm.values()))}.",
         archetype="Aggregate after deduction"),
    dict(topic="Data Interpretation", subtopic="DI - Caselets", code="CASELET_DI", format="MCQ", difficulty="Medium",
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
set_add("S3", "DISTRIBUTION+SCHEDULING", ctx3, [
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
    dict(topic="Logical Reasoning", subtopic="LR - Scheduling & Timelines", code="SCHEDULING", format="TITA", difficulty="Hard",
         question="If condition 3 were removed (all other conditions, including 10, remaining), how many different complete schedules (analyst, day, audit) would be possible?",
         options=[], answer=str(n_alt),
         solution=f"Exhaustive enumeration of all 5! x 5! day-audit assignments under the remaining conditions gives {n_alt} valid schedule(s).",
         archetype="Robustness / count of schedules after relaxing a constraint"),
    dict(topic="Logical Reasoning", subtopic="LR - Arrangements", code="ARRANGE", format="MCQ", difficulty="Easy",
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
set_add("S4", "NUMBER_PUZZLE+LOGICAL_DEDUCTION", ctx4, [
    dict(topic="Logical Reasoning", subtopic="LR - Number Puzzles/Grids", code="NUMBER_PUZZLE", format="TITA", difficulty="Medium",
         question="What number is in the centre cell?", options=[], answer=str(G[4]),
         solution=f"Enumerating all arrangements that meet the row and column sums gives {len(base4)} grids. Imposing (i)-(iii) leaves exactly one: "
                  f"{G[0:3]} / {G[3:6]} / {G[6:9]}. Centre = {G[4]}.",
         archetype="Magic-sum grid with partial clues"),
    dict(topic="Logical Reasoning", subtopic="LR - Number Puzzles/Grids", code="NUMBER_PUZZLE", format="TITA", difficulty="Medium",
         question="What is the sum of the numbers in the four corner cells?", options=[], answer=str(G[0] + G[2] + G[6] + G[8]),
         solution=f"Corners: {G[0]}, {G[2]}, {G[6]}, {G[8]}; sum = {G[0] + G[2] + G[6] + G[8]}.", archetype="Grid read-off"),
    dict(topic="Logical Reasoning", subtopic="LR - Logical Deduction/Rules", code="LOGICAL_DEDUCTION", format="MCQ", difficulty="Hard",
         question="If clue (ii) were removed, how many different grids would satisfy all the remaining conditions?",
         options=["1", "2", "3", "4"], answer=str(len(relaxed)),
         solution=f"With only the sums, (i) and (iii), the valid grids are: " + "; ".join(f"{x[0:3]}/{x[3:6]}/{x[6:9]}" for x in relaxed) + f" - {len(relaxed)} grids.",
         archetype="Constraint relaxation count"),
    dict(topic="Logical Reasoning", subtopic="LR - Logical Deduction/Rules", code="LOGICAL_DEDUCTION", format="MCQ", difficulty="Hard",
         question="Considering ONLY the row and column sums (ignore clues (i)-(iii)), which of the following statements MUST be true?",
         options=list(cand_statements.keys()), answer=must[0],
         solution=f"Over all {len(base4)} grids meeting the sums, only the stated option holds in every case; each of the other statements fails in at least one grid "
                  "(e.g. 5 appears in the middle row of (3,1,8)/(6,5,4)/(2,9,7); the centre is odd in (1,3,8)/(6,7,2)/(4,5,9); 1 is in the bottom row in (3,4,5)/(7,2,6)/(1,9,8)). Why 7 can never be in the top row: the top row sums to 12, "
                  "so 7 would need a pair summing to 5 from {1,4} or {2,3}; checking each case against the column sums 11, 15, 19 leaves no valid completion (confirmed exhaustively).",
         archetype="Necessity over all solutions"),
])

# ---- Set 5: GAMES + ROUTES + VENN ----
TEAMS = ['Ants', 'Bees', 'Cats', 'Dogs']; PAIRS = [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)]
target = [7, 4, 4, 1]
gs = []
for res in itertools.product('HDA', repeat=6):
    pts = [0] * 4
    for (x_, y_), r_ in zip(PAIRS, res):
        if r_ == 'H': pts[x_] += 3
        elif r_ == 'A': pts[y_] += 3
        else: pts[x_] += 1; pts[y_] += 1
    if pts == target and res[2] != 'H':  # Dogs did not lose to Ants
        gs.append(res)
check(len(gs) == 1, f"S5 unique {len(gs)}")
res5 = dict(zip([(TEAMS[x_], TEAMS[y_]) for x_, y_ in PAIRS], gs[0]))
bc = {'H': 'Bees won', 'A': 'Cats won', 'D': 'The match was drawn'}[res5[('Bees', 'Cats')]]
roads = {('A', 'B'): 40, ('B', 'C'): 30, ('C', 'D'): 50, ('A', 'D'): 120, ('A', 'C'): 80, ('B', 'D'): 70}
nodes = 'ABCD'; INF = 10 ** 9
dist = {(u, v): (0 if u == v else INF) for u in nodes for v in nodes}
for (u, v), w in roads.items(): dist[(u, v)] = dist[(v, u)] = w
for k_ in nodes:
    for i_ in nodes:
        for j_ in nodes:
            dist[(i_, j_)] = min(dist[(i_, j_)], dist[(i_, k_)] + dist[(k_, j_)])
dogs_travel = dist[('D', 'A')] + dist[('D', 'B')] + dist[('D', 'C')]
ants_fans, dogs_fans, total = 10 * target[0], 60, 120
only_ants = total - dogs_fans
ctx5 = ("Four clubs - Ants, Bees, Cats and Dogs - are based in towns A, B, C and D respectively. In a league, each club played every other club exactly once. "
        "A win earned 3 points, a draw 1 point and a loss 0 points. Final points: Ants 7, Bees 4, Cats 4, Dogs 1. Dogs did not lose to Ants.\n"
        "Every match was played in the home town of the club whose name comes first alphabetically; the visiting club travelled there by the shortest road route. "
        "Direct roads (km): A-B 40, B-C 30, C-D 50, A-D 120, A-C 80, B-D 70.\n"
        "At the Ants-Dogs match, each of the 120 spectators supported at least one of the two clubs. The number of Ants supporters was 10 times Ants' final points, "
        "and 60 spectators supported Dogs.")
set_add("S5", "GAMES_TOURN+ROUTES_NETWORK+VENN_SETS", ctx5, [
    dict(topic="Logical Reasoning", subtopic="LR - Games & Tournaments", code="GAMES_TOURN", format="MCQ", difficulty="Hard",
         question="What was the result of the match between Bees and Cats?",
         options=["Bees won", "Cats won", "The match was drawn", "Cannot be determined"], answer=bc,
         solution="Dogs' 1 point must be a draw. Since Dogs did not lose to Ants, Dogs drew with Ants and lost to Bees and Cats. Ants then have 7 = 1 + 3 + 3, so Ants beat "
                  "Bees and Cats. Bees have 4 = 0 (vs Ants) + 3 (vs Dogs) + 1, so Bees-Cats was a draw (consistent with Cats' 4 = 0 + 3 + 1). "
                  "Exhaustive enumeration of all 3^6 outcomes confirms that this is the only result table.",
         archetype="Points-table reconstruction"),
    dict(topic="Logical Reasoning", subtopic="LR - Routes & Networks", code="ROUTES_NETWORK", format="TITA", difficulty="Medium",
         question="What was the total one-way distance, in km, that Dogs travelled for its three away matches?",
         options=[], answer=str(dogs_travel),
         solution=f"Dogs is alphabetically last, so it played all three matches away (at A, B and C). Shortest routes: D->A = min(120, D-B-A 110, D-C-B-A 120, D-C-A 130) "
                  f"= {dist[('D', 'A')]}; D->B = min(70, D-C-B 80) = {dist[('D', 'B')]}; D->C = {dist[('D', 'C')]}. Total = {dogs_travel} km.",
         archetype="Shortest paths on a small weighted graph"),
    dict(topic="Logical Reasoning", subtopic="LR - Venn/Set-based", code="VENN_SETS", format="TITA", difficulty="Easy",
         question="How many spectators at the Ants-Dogs match supported only Ants?", options=[], answer=str(only_ants),
         solution=f"Ants supporters = 10 x 7 = 70 and Dogs supporters = 60. Both = 70 + 60 - 120 = 10. Only Ants = 70 - 10 = {only_ants}.",
         archetype="Two-set inclusion-exclusion"),
])
check(dogs_travel == 230 and only_ants == 60, "S5 values")

# VARC section, rationale attachment and output writers live in a companion file (same namespace)
exec(compile((Path(__file__).parent / "bank_part2_varc_and_output.py").read_text(encoding="utf-8"), "bank_part2_varc_and_output.py", "exec"))
