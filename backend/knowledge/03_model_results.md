---
title: Salary prediction model results
source_url: Project model notebook (model training), scikit-learn
---
# How the salary prediction model works

## Task and inputs
The model estimates annual salary in USD (salary_usd) from country, job role, AI
specialization, experience level, experience years, education, industry, company size
and work mode. Bonus, salary percentile, employee satisfaction, job security, promotion
speed and layoff risk are excluded because they are outcomes of salary or are not known
in advance (data leakage).

## Results
The data was split 80% for training and 20% for testing. A baseline that always predicts
the average salary had an MAE of about 35,400 USD. Linear Regression reached an MAE of
about 11,800, an RMSE of about 15,000 and an R-squared of about 0.88. The Random Forest
reached an MAE of about 9,400, an RMSE of about 12,100 and an R-squared of about 0.92,
so it was the best model. MAE is the typical error in dollars; R-squared is the share of
salary variation the model explains.

## What drives predictions
For the Random Forest, experience years has the highest importance (about 0.57),
followed by the countries India (about 0.15) and Brazil (about 0.13), the Data Analyst
role (about 0.07) and the USA (about 0.04). This matches the EDA: experience and
country matter most.

## Limitations
The high R-squared is partly because the dataset appears to be simulated, so real-world
salaries would be less predictable. Predictions are estimates for this dataset only, are
not a guarantee of real pay, and the model has no data for countries outside the 12 in
the dataset.