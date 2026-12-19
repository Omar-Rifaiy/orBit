from .schemas import TransportationProblem


def balance_problem(
    problem: TransportationProblem,
) -> TransportationProblem:
    """
    Balance a transportation problem by adding a dummy
    source or destination when necessary.
    """

    # No changes are needed if the problem is already balanced.
    if problem.is_balanced:
        return problem

    # Create copies to avoid modifying the original problem.
    costs = [row.copy() for row in problem.costs]
    supply = problem.supply.copy()
    demand = problem.demand.copy()

    # Case 1: Total supply is greater than total demand.
    if problem.total_supply > problem.total_demand:
        dummy_demand = problem.total_supply - problem.total_demand

        # Add a dummy destination with zero transportation cost.
        for row in costs:
            row.append(0.0)

        demand.append(dummy_demand)

    # Case 2: Total demand is greater than total supply.
    else:
        dummy_supply = problem.total_demand - problem.total_supply

        # Add a dummy source with zero transportation cost.
        costs.append([0.0] * len(demand))

        supply.append(dummy_supply)

    # Return a new validated TransportationProblem instance.
    return TransportationProblem(
        costs=costs,
        supply=supply,
        demand=demand,
    )
