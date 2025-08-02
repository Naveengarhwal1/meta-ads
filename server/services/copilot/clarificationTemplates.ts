// Predefined clarification templates for Meta ads queries
export interface ClarificationTemplate {
  id: string;
  trigger: string[]; // Keywords that trigger this clarification
  questions: ClarificationQuestion[];
}

export interface ClarificationQuestion {
  id: string;
  text: string;
  type: 'single-choice' | 'multi-choice' | 'date-range' | 'number' | 'text';
  options?: ClarificationOption[];
  required: boolean;
  dependsOn?: string; // ID of another question this depends on
  condition?: (previousAnswers: Record<string, any>) => boolean;
}

export interface ClarificationOption {
  value: string;
  label: string;
  description?: string;
}

// Time period clarifications
export const TIME_PERIOD_OPTIONS: ClarificationOption[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_14_days', label: 'Last 14 days' },
  { value: 'last_30_days', label: 'Last 30 days' },
  { value: 'last_90_days', label: 'Last 90 days' },
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'this_quarter', label: 'This quarter' },
  { value: 'last_quarter', label: 'Last quarter' },
  { value: 'this_year', label: 'This year' },
  { value: 'last_year', label: 'Last year' },
  { value: 'custom', label: 'Custom date range' }
];

// Performance metric definitions
export const PERFORMANCE_METRIC_OPTIONS: ClarificationOption[] = [
  { value: 'roas', label: 'ROAS (Return on Ad Spend)', description: 'Revenue generated per dollar spent' },
  { value: 'cpa', label: 'CPA (Cost Per Acquisition)', description: 'Average cost to acquire a customer' },
  { value: 'ctr', label: 'CTR (Click-Through Rate)', description: 'Percentage of impressions that resulted in clicks' },
  { value: 'conversions', label: 'Total Conversions', description: 'Number of desired actions completed' },
  { value: 'revenue', label: 'Revenue', description: 'Total revenue generated' },
  { value: 'spend', label: 'Ad Spend', description: 'Total amount spent on ads' },
  { value: 'impressions', label: 'Impressions', description: 'Number of times ads were shown' },
  { value: 'clicks', label: 'Clicks', description: 'Number of clicks on ads' },
  { value: 'cpm', label: 'CPM (Cost Per Mille)', description: 'Cost per 1,000 impressions' },
  { value: 'cpc', label: 'CPC (Cost Per Click)', description: 'Average cost per click' },
  { value: 'conversion_rate', label: 'Conversion Rate', description: 'Percentage of clicks that resulted in conversions' }
];

// Comparison base options
export const COMPARISON_OPTIONS: ClarificationOption[] = [
  { value: 'previous_period', label: 'Previous period', description: 'Compare to the preceding time period of equal length' },
  { value: 'same_period_last_year', label: 'Same period last year', description: 'Year-over-year comparison' },
  { value: 'same_period_last_month', label: 'Same period last month', description: 'Month-over-month comparison' },
  { value: 'account_average', label: 'Account average', description: 'Compare to overall account performance' },
  { value: 'custom_baseline', label: 'Custom baseline', description: 'Define your own comparison period' },
  { value: 'no_comparison', label: 'No comparison', description: 'Show absolute values only' }
];

// Level of analysis
export const ANALYSIS_LEVEL_OPTIONS: ClarificationOption[] = [
  { value: 'campaign', label: 'Campaign level', description: 'Analyze at the campaign level' },
  { value: 'adset', label: 'Ad Set level', description: 'Analyze at the ad set level' },
  { value: 'ad', label: 'Ad level', description: 'Analyze individual ads' },
  { value: 'creative', label: 'Creative level', description: 'Analyze creative assets' },
  { value: 'audience', label: 'Audience level', description: 'Analyze by audience segments' }
];

// Clarification templates
export const CLARIFICATION_TEMPLATES: ClarificationTemplate[] = [
  // Performance queries
  {
    id: 'performance_analysis',
    trigger: ['best', 'worst', 'top', 'bottom', 'performing', 'performance'],
    questions: [
      {
        id: 'metric',
        text: 'What metric would you like to analyze?',
        type: 'single-choice',
        options: PERFORMANCE_METRIC_OPTIONS,
        required: true
      },
      {
        id: 'time_period',
        text: 'What time period would you like to analyze?',
        type: 'single-choice',
        options: TIME_PERIOD_OPTIONS,
        required: true
      },
      {
        id: 'level',
        text: 'At what level would you like to analyze?',
        type: 'single-choice',
        options: ANALYSIS_LEVEL_OPTIONS,
        required: true
      },
      {
        id: 'comparison',
        text: 'Would you like to compare this to another period?',
        type: 'single-choice',
        options: COMPARISON_OPTIONS,
        required: false
      },
      {
        id: 'limit',
        text: 'How many results would you like to see?',
        type: 'single-choice',
        options: [
          { value: '5', label: 'Top 5' },
          { value: '10', label: 'Top 10' },
          { value: '20', label: 'Top 20' },
          { value: '50', label: 'Top 50' },
          { value: 'all', label: 'All results' }
        ],
        required: false
      }
    ]
  },

  // Trend analysis
  {
    id: 'trend_analysis',
    trigger: ['trend', 'trending', 'change', 'growth', 'decline', 'increase', 'decrease'],
    questions: [
      {
        id: 'metric',
        text: 'What metric trend would you like to analyze?',
        type: 'multi-choice',
        options: PERFORMANCE_METRIC_OPTIONS,
        required: true
      },
      {
        id: 'time_period',
        text: 'Over what time period?',
        type: 'single-choice',
        options: TIME_PERIOD_OPTIONS,
        required: true
      },
      {
        id: 'granularity',
        text: 'How detailed should the trend analysis be?',
        type: 'single-choice',
        options: [
          { value: 'daily', label: 'Daily' },
          { value: 'weekly', label: 'Weekly' },
          { value: 'monthly', label: 'Monthly' },
          { value: 'quarterly', label: 'Quarterly' }
        ],
        required: true
      },
      {
        id: 'breakdown',
        text: 'Would you like to break down the trend by any dimension?',
        type: 'single-choice',
        options: [
          { value: 'none', label: 'No breakdown' },
          { value: 'campaign', label: 'By Campaign' },
          { value: 'audience', label: 'By Audience' },
          { value: 'placement', label: 'By Placement' },
          { value: 'device', label: 'By Device' },
          { value: 'creative_type', label: 'By Creative Type' }
        ],
        required: false
      }
    ]
  },

  // Budget optimization
  {
    id: 'budget_optimization',
    trigger: ['budget', 'spend', 'cost', 'optimize budget', 'allocation'],
    questions: [
      {
        id: 'goal',
        text: 'What is your primary optimization goal?',
        type: 'single-choice',
        options: [
          { value: 'maximize_roas', label: 'Maximize ROAS' },
          { value: 'minimize_cpa', label: 'Minimize CPA' },
          { value: 'maximize_conversions', label: 'Maximize Conversions' },
          { value: 'maximize_reach', label: 'Maximize Reach' },
          { value: 'balance_performance', label: 'Balance Overall Performance' }
        ],
        required: true
      },
      {
        id: 'constraint',
        text: 'Do you have any budget constraints?',
        type: 'single-choice',
        options: [
          { value: 'maintain_current', label: 'Maintain current total budget' },
          { value: 'increase_budget', label: 'I can increase budget' },
          { value: 'decrease_budget', label: 'I need to decrease budget' },
          { value: 'flexible', label: 'Budget is flexible' }
        ],
        required: true
      },
      {
        id: 'time_frame',
        text: 'When would you like to implement these changes?',
        type: 'single-choice',
        options: [
          { value: 'immediately', label: 'Immediately' },
          { value: 'next_week', label: 'Next week' },
          { value: 'next_month', label: 'Next month' },
          { value: 'custom', label: 'Custom timeline' }
        ],
        required: false
      }
    ]
  },

  // Creative analysis
  {
    id: 'creative_analysis',
    trigger: ['creative', 'image', 'video', 'ad copy', 'messaging', 'visual'],
    questions: [
      {
        id: 'creative_aspect',
        text: 'What aspect of creatives would you like to analyze?',
        type: 'multi-choice',
        options: [
          { value: 'visual_theme', label: 'Visual themes & mood' },
          { value: 'messaging', label: 'Core messaging & value props' },
          { value: 'cta', label: 'Call-to-action effectiveness' },
          { value: 'format', label: 'Creative format (image/video/carousel)' },
          { value: 'color_scheme', label: 'Color schemes' },
          { value: 'text_overlay', label: 'Text overlay usage' }
        ],
        required: true
      },
      {
        id: 'performance_correlation',
        text: 'How would you like to measure creative performance?',
        type: 'single-choice',
        options: PERFORMANCE_METRIC_OPTIONS,
        required: true
      },
      {
        id: 'time_period',
        text: 'What time period should we analyze?',
        type: 'single-choice',
        options: TIME_PERIOD_OPTIONS,
        required: true
      }
    ]
  },

  // Audience insights
  {
    id: 'audience_analysis',
    trigger: ['audience', 'demographic', 'targeting', 'segment', 'cohort'],
    questions: [
      {
        id: 'audience_dimension',
        text: 'What audience dimensions would you like to analyze?',
        type: 'multi-choice',
        options: [
          { value: 'age', label: 'Age groups' },
          { value: 'gender', label: 'Gender' },
          { value: 'location', label: 'Geographic location' },
          { value: 'interests', label: 'Interests' },
          { value: 'behaviors', label: 'Behaviors' },
          { value: 'custom_audiences', label: 'Custom audiences' },
          { value: 'lookalike', label: 'Lookalike audiences' }
        ],
        required: true
      },
      {
        id: 'metric',
        text: 'What metrics should we use to evaluate audience performance?',
        type: 'multi-choice',
        options: PERFORMANCE_METRIC_OPTIONS,
        required: true
      },
      {
        id: 'action',
        text: 'What would you like to do with these insights?',
        type: 'single-choice',
        options: [
          { value: 'identify_best', label: 'Identify best performing audiences' },
          { value: 'find_opportunities', label: 'Find new audience opportunities' },
          { value: 'optimize_targeting', label: 'Optimize current targeting' },
          { value: 'create_lookalikes', label: 'Create lookalike audiences' }
        ],
        required: false
      }
    ]
  },

  // Anomaly detection
  {
    id: 'anomaly_detection',
    trigger: ['anomaly', 'unusual', 'spike', 'drop', 'sudden', 'unexpected'],
    questions: [
      {
        id: 'metric',
        text: 'Which metrics should we monitor for anomalies?',
        type: 'multi-choice',
        options: PERFORMANCE_METRIC_OPTIONS,
        required: true
      },
      {
        id: 'sensitivity',
        text: 'How sensitive should the anomaly detection be?',
        type: 'single-choice',
        options: [
          { value: 'high', label: 'High sensitivity', description: 'Flag even small deviations' },
          { value: 'medium', label: 'Medium sensitivity', description: 'Flag moderate deviations' },
          { value: 'low', label: 'Low sensitivity', description: 'Flag only major deviations' }
        ],
        required: true
      },
      {
        id: 'time_window',
        text: 'What time window should we analyze?',
        type: 'single-choice',
        options: [
          { value: 'last_24_hours', label: 'Last 24 hours' },
          { value: 'last_7_days', label: 'Last 7 days' },
          { value: 'last_30_days', label: 'Last 30 days' },
          { value: 'custom', label: 'Custom period' }
        ],
        required: true
      }
    ]
  }
];

// Helper function to find matching template
export function findMatchingTemplate(query: string): ClarificationTemplate | null {
  const lowerQuery = query.toLowerCase();
  
  for (const template of CLARIFICATION_TEMPLATES) {
    if (template.trigger.some(trigger => lowerQuery.includes(trigger))) {
      return template;
    }
  }
  
  return null;
}

// Helper function to get next question based on previous answers
export function getNextQuestion(
  template: ClarificationTemplate,
  answeredQuestions: Set<string>,
  answers: Record<string, any>
): ClarificationQuestion | null {
  for (const question of template.questions) {
    // Skip if already answered
    if (answeredQuestions.has(question.id)) continue;
    
    // Check dependencies
    if (question.dependsOn && !answeredQuestions.has(question.dependsOn)) continue;
    
    // Check conditions
    if (question.condition && !question.condition(answers)) continue;
    
    return question;
  }
  
  return null;
}