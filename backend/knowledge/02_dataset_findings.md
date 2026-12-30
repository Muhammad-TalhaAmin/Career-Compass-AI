---
title: EDA findings on AI and data salaries
source_url: Project EDA notebook (eda.ipynb), Global AI & Data Jobs Salary Dataset
---
# Key findings from the exploratory data analysis

## Experience is the strongest driver of salary
In this dataset, average salary rises from about 61k USD for Entry level to about 77k
for Mid, about 105k for Senior and about 142k for Lead, so a Lead earns roughly 2.3 times
an Entry-level employee. Experience years correlate 0.72 with salary, and experience
level alone explains about 49% of the variation in salary.

## Country is the second driver
Average salary ranges from about 43k USD in India and 54k in Brazil to about 133k in the
USA, a gap of about 3.1 times. Singapore (about 117k) and Australia (about 111k) follow
the USA. The other countries fall between roughly 93k and 133k. Country explains about
30% of the variation in salary.

## Job role matters moderately
Data Analyst has the lowest median salary (about 63k USD) and Research Scientist the
highest (about 100k). Role explains only about 6% of the variation.

## Factors with almost no effect on salary
In this dataset, industry, work mode, company size, education level, AI specialization
and year each explain about 0% of the variation. Their average salaries differ by less
than 3%. For example, Remote averages about 96.4k, Onsite 96.5k and Hybrid 96.7k.
Education shows no salary premium, and remote jobs do not pay less.

## No trend over time
Average salary stays flat between 2020 and 2026 (about 96.2k to 96.9k USD), so the data
shows no salary growth or decline over these years.

## Salary distribution
Salary is right-skewed: the mean (about 96.5k USD) is above the median (about 87.5k).
There are 993 statistical outliers (1.1%), all high salaries, mostly Lead roles in
high-paying countries. They were kept because they are realistic.

## Hours and job security
Weekly working hours show essentially no correlation with salary (about 0.00), and
layoff risk is about the same across Remote, Hybrid and Onsite work.

## Columns that follow salary but are not causes
Bonus, employee satisfaction and job security correlate with salary (about 0.75, 0.63
and 0.43) but are consequences of pay rather than information a job seeker has in
advance, so they were excluded from the prediction model to avoid data leakage.

## Limitation
The categories are almost perfectly balanced and trends are flat, which suggests the
dataset may be simulated. These findings describe this dataset only and should not be
treated as real labor-market statistics.